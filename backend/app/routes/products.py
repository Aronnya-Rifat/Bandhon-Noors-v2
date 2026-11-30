from fastapi import (
    Query,
    APIRouter,
    Depends,
    HTTPException,
    Request,
    status,
)

from sqlalchemy.orm import Session
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError
from starlette.datastructures import UploadFile
from app.core.database import get_db
from app.core.dependencies import require_admin

from app.models.user import User

from app.schemas.product import (
    AdminProductPage,
    ProductCreate,
    ProductUpdate,
    ProductDetailResponse,
    ProductResponse,
    ProductListResponse,
    ProductPageResponse,
    ProductFilterOptions,
)

from app.services.product_service import (
    get_product,
    create_product,
    get_product_cards,
    get_new_arrivals,
    get_product_detail,
    update_product,
    deactivate_product,
    get_featured_products,
    get_products_by_category,
    get_admin_products,
    get_product_filter_options,
)
from app.schemas.product_editor import ProductEditorCreate, ProductEditorUpdate
from app.services.product_editor_service import save_product_editor


router = APIRouter(
    tags=["Products"],
)
async def _handle_product_editor_save(
    request: Request,
    db: Session,
    *,
    admin_id: int,
    product_id: int | None = None,
) -> ProductResponse:
    schema = ProductEditorCreate if product_id is None else ProductEditorUpdate
    content_type = request.headers.get("content-type", "").split(";", 1)[0]
    content_type = content_type.strip().lower()

    try:
        if content_type == "application/json":
            changes = schema.model_validate_json(await request.body())
            return await save_product_editor(
                db, changes, {}, admin_id=admin_id, product_id=product_id
            )

        if content_type == "multipart/form-data":
            async with request.form(max_files=20, max_fields=1) as form:
                payload_fields = form.getlist("payload")
                if len(payload_fields) != 1 or not isinstance(payload_fields[0], str):
                    raise ValueError("Provide exactly one JSON payload field.")

                files: dict[str, UploadFile] = {}
                for key, value in form.multi_items():
                    if key == "payload":
                        continue
                    if not isinstance(value, UploadFile) or key in files:
                        raise ValueError("Each image field must contain one file.")
                    files[key] = value

                changes = schema.model_validate_json(payload_fields[0])
                return await save_product_editor(
                    db, changes, files, admin_id=admin_id, product_id=product_id
                )

        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Send application/json or multipart/form-data.",
        )

    except ValidationError as error:
        first_error = error.errors(include_input=False)[0]
        field = ".".join(str(part) for part in first_error["loc"])
        message = first_error["msg"]
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field}: {message}" if field else message,
        ) from error
    except LookupError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        ) from error
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        ) from error
    except IntegrityError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The product changes conflict with existing data. Reload the product and try again.",
        ) from error


@router.post(
    "/admin/product-editor",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_product_from_editor(
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
) -> ProductResponse:
    return await _handle_product_editor_save(request, db, admin_id=admin.id)


@router.patch(
    "/admin/product-editor/{product_id}",
    response_model=ProductResponse,
)
async def update_product_from_editor(
    product_id: int,
    request: Request,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
) -> ProductResponse:
    return await _handle_product_editor_save(
        request, db, admin_id=admin.id, product_id=product_id
    )
@router.get(
    "/admin/products",
    response_model=AdminProductPage,
)
def admin_product_list(
    page: int = Query(
        default=1,
        ge=1,
    ),
    page_size: int = Query(
        default=50,
        ge=1,
        le=50,
    ),
    query: str | None = None,
    category_id: int | None = None,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Return paginated products for
    the admin dashboard.
    """

    return get_admin_products(
        db=db,
        page=page,
        page_size=page_size,
        query=query,
        category_id=category_id,
    )

@router.post(
    "/admin/products",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
def create(
    data: ProductCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Create product.

    ADMIN and SUPER_ADMIN only.
    """

    try:
        return create_product(
            db=db,
            data=data,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )



@router.get(
    "/products",
    response_model=ProductPageResponse,
)
def list_products(
    category: str | None = None,
    subcategory: str | None = None,
    query: str | None = None,
    sort: str | None = None,
    size: str | None = None,
    color: str | None = None,
    page: int = Query(
        default=1,
        ge=1,
    ),
    page_size: int = Query(
        default=24,
        ge=1,
        le=48,
    ),
    db: Session = Depends(get_db),
):
    return get_product_cards(
        db=db,
        category=category,
        subcategory=subcategory,
        query=query,
        sort=sort,
        size=size,
        color=color,
        page=page,
        page_size=page_size,
    )

@router.get(
    "/products/new-arrivals",
    response_model=list[ProductListResponse],
)
def new_arrivals(
    db: Session = Depends(get_db),
):
    """
    Get latest 20 products
    for homepage new arrivals.
    """

    return get_new_arrivals(
        db=db,
    )
    
@router.get(
    "/products/category/{category_id}",
    response_model=list[ProductListResponse],
)
def products_by_category(
    category_id: int,
    db: Session = Depends(get_db),
):
    """
    Get products for a collection.

    Includes subcategories.
    """

    return get_products_by_category(
        db=db,
        category_id=category_id,
    )

@router.get(
    "/products/featured",
    response_model=list[ProductListResponse],
)
def featured_products(
    db: Session = Depends(get_db),
):

    return get_featured_products(
        db=db,
    )
@router.get(
    "/products/filter-options",
    response_model=ProductFilterOptions,
)
def product_filter_options(
    db: Session = Depends(get_db),
):
    return get_product_filter_options(
        db=db,
    )    
@router.get(
    "/products/{product_id}",
    response_model=ProductDetailResponse,
)
def get_one(
    product_id: int,
    db: Session = Depends(get_db),
):
    """
    Get single product.
    """

    try:
        return get_product_detail(
            db=db,
            product_id=product_id,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )


@router.get(
    "/admin/products/{product_id}",
    response_model=ProductResponse,
)
def admin_product_detail(
    product_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Return one active or inactive product.
    """

    try:
        return get_product(
            db=db,
            product_id=product_id,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )
@router.put(
    "/admin/products/{product_id}",
    response_model=ProductResponse,
)
def update(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Update product.

    ADMIN and SUPER_ADMIN only.
    """

    try:
        return update_product(
            db=db,
            product_id=product_id,
            data=data,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )



@router.delete(
    "/admin/products/{product_id}",
    response_model=ProductResponse,
)
def delete(
    product_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """
    Deactivate product.

    ADMIN and SUPER_ADMIN only.
    """

    try:
        return deactivate_product(
            db=db,
            product_id=product_id,
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )

