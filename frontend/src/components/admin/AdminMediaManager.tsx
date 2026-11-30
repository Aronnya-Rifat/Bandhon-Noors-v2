"use client";

import { ChangeEvent, useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";

import { ApiError, getApiAssetUrl } from "@/lib/api";
import { createCroppedImage } from "@/lib/crop-image";
import {
  deleteAdminProductMedia,
  getAdminProductMedia,
} from "@/services/admin-service";
import { useAuthStore } from "@/store/auth-store";
import type { AdminProductMedia } from "@/types/admin";

export interface PreparedProductImage {
  id: string;
  file: File;
  previewUrl: string;
  altText: string;
  isPrimary: boolean;
}

interface AdminMediaManagerProps {
  productId?: number;
  pendingImages?: PreparedProductImage[];
  onPendingImagesChange?: (images: PreparedProductImage[]) => void;
  onQueueMediaRemoval?: (mediaId: number) => void;
  onExistingPhotoOrderChange?: (ids: number[]) => void;
  onSelectExistingPrimary?: (id: number) => void;
  selectedExistingPrimaryId?: number | null;
  disabled?: boolean;
}

export default function AdminMediaManager({
  productId,
  pendingImages = [],
  onPendingImagesChange,
  onQueueMediaRemoval,
  onExistingPhotoOrderChange,
  onSelectExistingPrimary,
  selectedExistingPrimaryId,
  disabled = false,
}: AdminMediaManagerProps) {
  const token = useAuthStore((state) => state.token);

  const [media, setMedia] = useState<AdminProductMedia[]>([]);

  const [altText, setAltText] = useState("");

  const [isPrimary, setIsPrimary] = useState(false);

  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const [selectedName, setSelectedName] = useState("");

  const [crop, setCrop] = useState({
    x: 0,
    y: 0,
  });

  const [zoom, setZoom] = useState(1);

  const [croppedArea, setCroppedArea] = useState<Area | null>(null);

  const [isWorking, setIsWorking] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!productId) {
      setMedia([]);
      return;
    }

    let cancelled = false;

    void getAdminProductMedia(productId)
      .then((items) => {
        if (!cancelled) {
          setMedia(items);
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : "Unable to load media.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [productId]);

  function closeCropper() {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }

    setSelectedImage(null);
    setSelectedName("");
    setCroppedArea(null);
    setCrop({
      x: 0,
      y: 0,
    });
    setZoom(1);
  }

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    event.target.value = "";
    setMessage(null);

    if (!file) {
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("The image must be 5 MB or smaller.");
      return;
    }

    setError(null);
    setSelectedName(file.name);
    setSelectedImage(URL.createObjectURL(file));
  }

  async function prepareImage() {
    if (!selectedImage || !croppedArea || !onPendingImagesChange) {
      return;
    }

    setError(null);
    setMessage("Preparing image preview...");
    setIsWorking(true);

    try {
      const croppedFile = await createCroppedImage(
        selectedImage,
        croppedArea,
        selectedName,
      );

      const shouldBePrimary =
        isPrimary || (media.length === 0 && pendingImages.length === 0);

      const preparedImage: PreparedProductImage = {
        id: crypto.randomUUID(),
        file: croppedFile,
        previewUrl: URL.createObjectURL(croppedFile),
        altText: altText.trim(),
        isPrimary: shouldBePrimary,
      };

      const updatedImages = shouldBePrimary
        ? [
            ...pendingImages.map((image) => ({
              ...image,
              isPrimary: false,
            })),
            preparedImage,
          ]
        : [...pendingImages, preparedImage];

      onPendingImagesChange(updatedImages);

      setAltText("");
      setIsPrimary(false);
      setMessage("Image prepared. It will upload when the product is saved.");

      closeCropper();
    } catch (requestError) {
      setMessage(null);

      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to prepare the image.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  function removePendingImage(imageId: string) {
    if (!onPendingImagesChange) {
      return;
    }

    const image = pendingImages.find((item) => item.id === imageId);

    if (image) {
      URL.revokeObjectURL(image.previewUrl);
    }

    onPendingImagesChange(pendingImages.filter((item) => item.id !== imageId));
  }

  function makePendingImagePrimary(imageId: string) {
    if (!onPendingImagesChange) {
      return;
    }

    onPendingImagesChange(
      pendingImages.map((image) => ({
        ...image,
        isPrimary: image.id === imageId,
      })),
    );
  }

  function moveExistingPhoto(index: number, direction: -1 | 1) {
    if (!onExistingPhotoOrderChange) return;

    const target = index + direction;
    if (target < 0 || target >= media.length) return;

    const reordered = [...media];
    [reordered[index], reordered[target]] = [
      reordered[target],
      reordered[index],
    ];
    setMedia(reordered);
    onExistingPhotoOrderChange(reordered.map((item) => item.id));
  }

  async function handleDelete(mediaId: number) {
    if (!token || !window.confirm("Remove this product image?")) {
      return;
    }
    if (onQueueMediaRemoval) {
      onQueueMediaRemoval(mediaId);
      setMedia((items) => items.filter((item) => item.id !== mediaId));
      setError(null);
      setMessage("Photo marked for removal. Click Update Product to apply it.");
      return;
    }

    setIsWorking(true);
    setError(null);
    setMessage(null);

    try {
      await deleteAdminProductMedia(token, mediaId);

      setMedia((items) => items.filter((item) => item.id !== mediaId));
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Unable to remove the image.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  return (
    <section className="h-full rounded-2xl border border-purple-100 bg-white shadow-sm">
      <div className="border-b border-purple-100 px-5 py-4">
        <h2 className="text-lg font-semibold text-purple-950">
          Product Images
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Select images now. They will upload when the product is saved.
        </p>
      </div>

      <div className="p-5">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {message && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-800"
          >
            {message}
          </p>
        )}

        <div className="grid gap-3">
          <input
            value={altText}
            onChange={(event) => setAltText(event.target.value)}
            placeholder="Image description"
            disabled={disabled || isWorking}
            className="rounded-xl border border-gray-200 px-3 py-3"
          />

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={isPrimary}
              disabled={disabled || isWorking}
              onChange={(event) => setIsPrimary(event.target.checked)}
            />
            Set as primary image
          </label>
        </div>

        <label
          className={`
            mt-4
            inline-flex
            cursor-pointer
            items-center
            justify-center
            rounded-xl
            bg-purple-700
            px-5
            py-3
            text-sm
            font-medium
            text-white
            ${disabled || isWorking ? "pointer-events-none opacity-50" : ""}
          `}
        >
          Select and Crop Image
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled || isWorking}
            onChange={handleFileSelection}
            className="hidden"
          />
        </label>

        {media.length === 0 && pendingImages.length === 0 ? (
          <div className="mt-5 flex min-h-64 items-center justify-center rounded-xl border border-dashed border-purple-200 bg-purple-50/40 p-6 text-center">
            <div>
              <p className="font-medium text-purple-950">
                No product images selected
              </p>

              <p className="mt-2 text-sm leading-6 text-gray-500">
                Select an image, crop it to 4:5 and preview it before saving the
                product.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4">
            {media.map((item, index) => (
              <div
                key={`saved-${item.id}`}
                className="rounded-xl border border-gray-200 p-2"
              >
                <div className="aspect-[4/5] overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={getApiAssetUrl(item.thumbnail_url ?? item.file_url)}
                    alt={item.alt_text ?? "Product image"}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500">
                    {!pendingImages.some((image) => image.isPrimary) &&
                      (selectedExistingPrimaryId === null ||
                      selectedExistingPrimaryId === undefined
                        ? item.is_primary
                        : item.id === selectedExistingPrimaryId)}
                  </span>
                  {onExistingPhotoOrderChange && onSelectExistingPrimary ? (
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        type="button"
                        disabled={disabled || isWorking || index === 0}
                        onClick={() => moveExistingPhoto(index, -1)}
                        className="rounded border px-2 py-1 disabled:opacity-40"
                      >
                        Move earlier
                      </button>
                      <button
                        type="button"
                        disabled={
                          disabled || isWorking || index === media.length - 1
                        }
                        onClick={() => moveExistingPhoto(index, 1)}
                        className="rounded border px-2 py-1 disabled:opacity-40"
                      >
                        Move later
                      </button>
                      <button
                        type="button"
                        disabled={disabled || isWorking}
                        onClick={() => onSelectExistingPrimary(item.id)}
                        className="rounded border px-2 py-1 disabled:opacity-40"
                      >
                        Make primary
                      </button>
                    </div>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled || isWorking}
                    onClick={() => void handleDelete(item.id)}
                    className="text-xs font-medium text-red-600 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}

            {pendingImages.map((image) => (
              <div
                key={image.id}
                className="rounded-xl border border-purple-200 bg-purple-50 p-2"
              >
                <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={image.previewUrl}
                    alt={image.altText || "Prepared product image"}
                    className="h-full w-full object-cover"
                  />

                  <span className="absolute left-2 top-2 rounded-full bg-purple-700 px-2 py-1 text-[10px] font-semibold text-white">
                    Pending
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => makePendingImagePrimary(image.id)}
                    className={
                      image.isPrimary
                        ? "text-xs font-semibold text-purple-700"
                        : "text-xs text-gray-500"
                    }
                  >
                    {image.isPrimary ? "Primary" : "Make primary"}
                  </button>

                  <button
                    type="button"
                    disabled={disabled || isWorking}
                    onClick={() => removePendingImage(image.id)}
                    className="text-xs font-medium text-red-600 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selectedImage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white">
            <div className="border-b border-purple-100 px-5 py-4">
              <h3 className="font-semibold text-purple-950">
                Crop Product Image
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Move and zoom the image inside the 4:5 frame.
              </p>
            </div>

            <div className="relative h-[60vh] min-h-96 bg-black">
              <Cropper
                image={selectedImage}
                crop={crop}
                zoom={zoom}
                aspect={4 / 5}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_, pixels) => setCroppedArea(pixels)}
              />
            </div>

            <div className="space-y-4 p-5">
              <label className="block text-sm text-gray-700">
                Zoom
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                  className="mt-2 w-full accent-purple-700"
                />
              </label>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={closeCropper}
                  className="rounded-xl border border-gray-300 px-5 py-2 text-sm"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={isWorking || !croppedArea || !onPendingImagesChange}
                  onClick={() => void prepareImage()}
                  className="rounded-xl bg-purple-700 px-5 py-2 text-sm text-white disabled:opacity-50"
                >
                  {isWorking ? "Preparing..." : "Use Image"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
