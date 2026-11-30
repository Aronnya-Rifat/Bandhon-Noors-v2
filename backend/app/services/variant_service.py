from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.product_variant import ProductVariant

from app.schemas.variant import (
    VariantCreate,
    VariantUpdate,
)
from uuid import uuid4

def create_variant(
    db: Session,
    product_id: int,
    data: VariantCreate,
        *,
    commit: bool = True,
) -> ProductVariant:
    """
    Create a product variant.

    A permanent unique variant code is generated
    automatically when the administrator does not
    provide one.
    """

    product = (
        db.query(Product)
        .filter(
            Product.id == product_id
        )
        .first()
    )

    if product is None:
        raise ValueError(
            "Product not found"
        )

    requested_code = (
        data.variant_code.strip()
        if data.variant_code
        else None
    )

    if requested_code:
        existing = (
            db.query(ProductVariant)
            .filter(
                ProductVariant.variant_code
                == requested_code
            )
            .first()
        )

        if existing:
            raise ValueError(
                "Variant code already exists"
            )

    try:
        variant = ProductVariant(
            product_id=product_id,
            variant_code=(
                requested_code
                or (
                    "TEMP-V-"
                    f"{uuid4().hex}"
                )
            ),
            color_theme=data.color_theme,
            size=data.size,
            stock_quantity=(
                data.stock_quantity
            ),
            low_stock_threshold=(
                data.low_stock_threshold
            ),
            additional_price=(
                data.additional_price
            ),
        )

        db.add(variant)
        db.flush()

        if requested_code is None:
            variant.variant_code = (
                f"{product.product_code}"
                f"-V{variant.id:04d}"
            )

        if commit:
            db.commit()
        else:
            db.flush()
        db.refresh(variant)

        return variant

    except Exception:
        if commit:
            db.rollback()
        raise

def get_variants(
    db: Session,
    product_id: int,
) -> list[ProductVariant]:
    """
    Get variants of a product.
    """

    return (
        db.query(ProductVariant)
        .filter(
            ProductVariant.product_id
            == product_id
        )
        .order_by(ProductVariant.id)
        .all()
    )



def get_variant(
    db: Session,
    variant_id: int,
) -> ProductVariant:
    """
    Get a single variant.
    """

    variant = (
        db.query(ProductVariant)
        .filter(
            ProductVariant.id
            == variant_id
        )
        .first()
    )

    if variant is None:
        raise ValueError(
            "Variant not found"
        )

    return variant



def update_variant(
    db: Session,
    variant_id: int,
    data: VariantUpdate,
        *,
    commit: bool = True,
) -> ProductVariant:
    """
    Update variant.
    """

    variant = get_variant(
        db,
        variant_id,
    )
    if (
        data.variant_code is not None
        and data.variant_code != variant.variant_code
    ):
        existing = (
            db.query(ProductVariant)
            .filter(
                ProductVariant.variant_code == data.variant_code,
                ProductVariant.id != variant.id,
            )
            .first()
        )

        if existing is not None:
            raise ValueError("Variant code already exists")

        variant.variant_code = data.variant_code.strip()


    if data.color_theme is not None:
        variant.color_theme = (
            data.color_theme
        )


    if data.size is not None:
        variant.size = data.size


    if data.stock_quantity is not None:
        variant.stock_quantity = (
            data.stock_quantity
        )


    if data.low_stock_threshold is not None:
        variant.low_stock_threshold = (
            data.low_stock_threshold
        )


    if data.additional_price is not None:
        variant.additional_price = (
            data.additional_price
        )


    if commit:
        db.commit()
    else:
        db.flush()
    db.refresh(variant)

    return variant



def delete_variant(
    db: Session,
    variant_id: int,
        *,
    commit: bool = True,
) -> ProductVariant:
    """
    Delete variant.

    Variants are currently removed permanently.
    Inventory history will protect stock records later.
    """

    variant = get_variant(
        db,
        variant_id,
    )

    db.delete(variant)
    if commit:
        db.commit()
    else:
        db.flush()

    return variant
