from pydantic import BaseModel, Field, model_validator

from app.schemas.product import ProductCreate, ProductUpdate
from app.schemas.variant import VariantCreate, VariantUpdate


class ExistingVariantEdit(BaseModel):
    id: int = Field(gt=0)
    changes: VariantUpdate


class ExistingImageEdit(BaseModel):
    id: int = Field(gt=0)
    display_order: int = Field(ge=0)
    alt_text: str | None = None


class NewImageInput(BaseModel):
    # The multipart field name containing this image.
    file_key: str = Field(pattern=r"^image_[0-9]+$")
    display_order: int = Field(ge=0)
    alt_text: str | None = None


class PrimaryImageSelection(BaseModel):
    # Exactly one field is set when selecting a primary image.
    media_id: int | None = Field(default=None, gt=0)
    file_key: str | None = Field(default=None, pattern=r"^image_[0-9]+$")

    @model_validator(mode="after")
    def validate_reference(self) -> "PrimaryImageSelection":
        if (self.media_id is None) == (self.file_key is None):
            raise ValueError("Select one existing image or one new image.")
        return self


class ProductEditorChanges(BaseModel):
    new_variants: list[VariantCreate] = Field(default_factory=list)
    variant_updates: list[ExistingVariantEdit] = Field(default_factory=list)
    delete_variant_ids: list[int] = Field(default_factory=list)

    new_images: list[NewImageInput] = Field(default_factory=list)
    image_updates: list[ExistingImageEdit] = Field(default_factory=list)
    delete_image_ids: list[int] = Field(default_factory=list)
    primary_image: PrimaryImageSelection | None = None


class ProductEditorCreate(ProductEditorChanges):
    product: ProductCreate


class ProductEditorUpdate(ProductEditorChanges):
    product: ProductUpdate = Field(default_factory=ProductUpdate)
