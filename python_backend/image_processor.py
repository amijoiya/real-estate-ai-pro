
from pathlib import Path
import argparse

import numpy as np
from PIL import Image, ImageEnhance


def enhance_image(
    input_path,
    output_path,
    brightness=1.10,
    contrast=1.12,
    color=1.08,
    sharpness=1.10,
):
    """
    Enhance a property photograph using Pillow.
    NumPy calculates image statistics.
    """

    input_path = Path(input_path)
    output_path = Path(output_path)

    if not input_path.exists():
        raise FileNotFoundError(
            f"Input image not found: {input_path}"
        )

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with Image.open(input_path) as source:
        original = source.convert("RGB")

    original_array = np.asarray(original, dtype=np.float32)

    original_mean = float(original_array.mean())
    original_std = float(original_array.std())

    # Apply actual image enhancements
    enhanced = ImageEnhance.Brightness(original).enhance(brightness)
    enhanced = ImageEnhance.Contrast(enhanced).enhance(contrast)
    enhanced = ImageEnhance.Color(enhanced).enhance(color)
    enhanced = ImageEnhance.Sharpness(enhanced).enhance(sharpness)

    # Calculate statistics using NumPy
    enhanced_array = np.asarray(enhanced, dtype=np.float32)

    enhanced_mean = float(enhanced_array.mean())
    enhanced_std = float(enhanced_array.std())

    # Save the processed image
    enhanced.save(output_path, quality=95)

    return {
        "input": str(input_path),
        "output": str(output_path),
        "width": enhanced.width,
        "height": enhanced.height,
        "original_mean": round(original_mean, 2),
        "enhanced_mean": round(enhanced_mean, 2),
        "original_std": round(original_std, 2),
        "enhanced_std": round(enhanced_std, 2),
        "status": "success",
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="PIXORA AI Property Image Enhancer"
    )

    parser.add_argument("input", help="Input image path")
    parser.add_argument("output", help="Output image path")

    args = parser.parse_args()

    try:
        result = enhance_image(
            args.input,
            args.output
        )

        print("\n========== PIXORA AI ==========")
        print("Image enhancement completed!")

        for key, value in result.items():
            print(f"{key}: {value}")

    except Exception as error:
        print(f"Processing failed: {error}")
        raise SystemExit(1)
