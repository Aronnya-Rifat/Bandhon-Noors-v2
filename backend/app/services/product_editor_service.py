import logging

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models.inventory import InventoryTransaction, InventoryTransactionType
from app.models.product import Product
from app.models.product_media import ProductMedia
from app.models.product_variant import ProductVariant
from app.schemas.media import MediaType, ProductMediaCreate
from app.schemas.product import ProductResponse
from app.schemas.product_editor import ProductEditorCreate, ProductEditorUpdate
from app.services.file_service import delete_file, save_image
from app.services.image_service import create_processed_image, create_thumbnail
from app.services.media_service import create_media, update_media
from app.services.product_service import create_product, update_product
from app.services.variant_service import (
    create_variant,
    delete_variant,
    update_variant,
)

logger = logging.getLogger(__name__)


def cleanup_files(paths: list[str | None]) -> None:
    for path in dict.fromkeys(paths):
        if not path:
            continue
        try:
            delete_file(path)
        except OSError:
            logger.exception("Could not remove product editor file: %s", path)


def check_row_ids(
    existing_ids: set[int],
    update_ids: list[int],
    delete_ids: list[int],
    label: str,
) -> None:
    requested_ids = update_ids + delete_ids

    if len(requested_ids) != len(set(requested_ids)):
        raise ValueError(f"A {label} can only be edited or removed once per save.")

    if not set(requested_ids).issubset(existing_ids):
        raise ValueError(f"A selected {label} does not belong to this product.")


async def save_product_editor(
    db: Session,
    changes: ProductEditorCreate | ProductEditorUpdate,
    files: dict[str, UploadFile],
    *,
    admin_id: int,
    product_id: int | None = None,
) -> ProductResponse:
    new_file_keys = [image.file_key for image in changes.new_images]

    if len(new_file_keys) != len(set(new_file_keys)):
        raise ValueError("Each new image must have a unique file key.")

    if set(new_file_keys) != set(files):
        raise ValueError("The uploaded files must match the new image entries.")

    raw_files: list[str | None] = []
    new_files: list[str | None] = []
    old_files: list[str | None] = []
    prepared_images: dict[str, ProductMediaCreate] = {}

    try:
        # Prepare new images before locking or updating database rows.
        for image in changes.new_images:
            source = await save_image(files[image.file_key])
            raw_files.append(source)

            processed = create_processed_image(source)
            new_files.append(processed)

            thumbnail = create_thumbnail(source)
            new_files.append(thumbnail)

            prepared_images[image.file_key] = ProductMediaCreate(
                file_url=processed,
                thumbnail_url=thumbnail,
                alt_text=image.alt_text,
                media_type=MediaType.IMAGE,
                display_order=image.display_order,
            )

        variant_ids: set[int] = set()
        media_by_id: dict[int, ProductMedia] = {}

        if product_id is not None:
            existing_product = db.scalar(
                select(Product).where(Product.id == product_id).with_for_update()
            )
            if existing_product is None:
                raise LookupError("Product not found.")

            variant_ids = set(
                db.scalars(
                    select(ProductVariant.id).where(
                        ProductVariant.product_id == product_id
                    )
                ).all()
            )
            media_by_id = {
                media.id: media
                for media in db.scalars(
                    select(ProductMedia).where(ProductMedia.product_id == product_id)
                ).all()
            }

        check_row_ids(
            variant_ids,
            [item.id for item in changes.variant_updates],
            changes.delete_variant_ids,
            "variant",
        )
        check_row_ids(
            set(media_by_id),
            [item.id for item in changes.image_updates],
            changes.delete_image_ids,
            "photo",
        )

        primary = changes.primary_image
        if primary is not None:
            if primary.media_id is not None and (
                primary.media_id not in media_by_id
                or primary.media_id in changes.delete_image_ids
            ):
                raise ValueError("The selected primary photo must remain on this product.")

            if primary.file_key is not None and primary.file_key not in prepared_images:
                raise ValueError("The selected primary photo was not uploaded.")

        if isinstance(changes, ProductEditorCreate):
            if product_id is not None:
                raise ValueError("Product creation cannot include an existing product ID.")
            product = create_product(db, changes.product, commit=False)
        else:
            if product_id is None:
                raise ValueError("A product ID is required to update a product.")

            if changes.product.model_fields_set:
                product = update_product(db, product_id, changes.product, commit=False)
            else:
                product = existing_product

        saved_product_id = product.id

        for change in changes.variant_updates:
            previous_stock = None
            if change.changes.stock_quantity is not None:
                current_variant = db.scalar(
                    select(ProductVariant)
                    .where(ProductVariant.id == change.id)
                    .with_for_update()
                    .execution_options(populate_existing=True)
                )
                if current_variant is None:
                    raise ValueError("The selected variant no longer exists.")
                previous_stock = current_variant.stock_quantity

            updated_variant = update_variant(
                db, change.id, change.changes, commit=False
            )

            if previous_stock is not None:
                difference = updated_variant.stock_quantity - previous_stock
                if difference:
                    db.add(
                        InventoryTransaction(
                            variant_id=updated_variant.id,
                            change_amount=difference,
                            transaction_type=InventoryTransactionType.ADJUSTMENT,
                            note="Stock set from product editor",
                            created_by=admin_id,
                        )
                    )
        for variant_id in changes.delete_variant_ids:
            delete_variant(db, variant_id, commit=False)

        for variant in changes.new_variants:
            create_variant(db, saved_product_id, variant, commit=False)

        for change in changes.image_updates:
            update_media(
                db,
                change.id,
                {
                    "display_order": change.display_order,
                    "alt_text": change.alt_text,
                },
                commit=False,
            )

        for media_id in changes.delete_image_ids:
            media = media_by_id[media_id]
            old_files.extend([media.file_url, media.thumbnail_url])
            db.delete(media)

        db.flush()

        added_media_ids: dict[str, int] = {}
        for file_key, image_data in prepared_images.items():
            media = create_media(db, saved_product_id, image_data, commit=False)
            added_media_ids[file_key] = media.id

        if primary is not None:
            primary_id = primary.media_id
            if primary.file_key is not None:
                primary_id = added_media_ids[primary.file_key]

            if primary_id is not None:
                update_media(db, primary_id, {"is_primary": True}, commit=False)

        result = ProductResponse.model_validate(product)
        db.commit()

    except Exception:
        db.rollback()
        cleanup_files(new_files)
        raise
    finally:
        cleanup_files(raw_files)

    cleanup_files(old_files)
    return result
