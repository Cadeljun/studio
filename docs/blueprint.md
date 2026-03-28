# **App Name**: PixelOpt

## Core Features:

- Batch Image Upload & Selection: Allow users to upload or drag-and-drop multiple images (JPEG, PNG, WEBP, BMP, TIFF) for batch processing.
- Compression Settings Configuration: Provide a user interface for selecting target format (JPEG, PNG, WEBP), quality (1-100), and optional max dimensions (width/height).
- Client-Side Image Compression: Perform efficient image compression directly within the browser, leveraging web-based image processing APIs to reduce server load.
- Browser-Based Quality Metrics Calculation: Calculate and display PSNR (Peak Signal-to-Noise Ratio) and SSIM (Structural Similarity Index) for compressed images in the browser.
- AI-Assisted Smart Compression: An AI tool analyzes image content and provides recommended compression settings (format, quality, etc.) to achieve optimal file size and perceived quality.
- Interactive Quality Report Display: Present an interactive summary table of processed images, showing original vs. compressed sizes, quality metrics, and allowing sorting.
- Bulk Download: Enable users to download all compressed images as a single ZIP archive, preserving original directory structure.

## Style Guidelines:

- Primary color: Sophisticated Indigo (#4D2999) to convey professionalism and technological efficiency.
- Background color: Soft Off-white (#ECECF3) with an indigo tint, providing a clean and bright canvas for data and controls.
- Accent color: Vibrant Cerulean Blue (#397EEB) for call-to-action buttons and interactive elements, ensuring strong contrast and visibility.
- Body and headline font: 'Inter', a grotesque-style sans-serif for its modern, neutral, and highly readable qualities, suitable for both concise labels and detailed reports.
- Utilize a consistent set of clean, line-based icons that visually communicate functions like upload, download, settings, and metrics in a professional manner.
- Adopt a structured, multi-column layout on wider screens to accommodate settings, progress, and results simultaneously, with a responsive design for smaller viewports focusing on sequential interaction.
- Implement subtle, functional animations for feedback, such as progress bar updates, loading states, and state transitions on compression settings changes, ensuring a smooth user experience without distraction.