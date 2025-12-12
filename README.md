# Product Labeler

A React Native / Expo application designed to scan products, organize them into containers, generate labels using Gemini AI, and export print-ready PowerPoint presentations.

## Features

- **Product Scanning**: Scan barcodes (EAN13, EAN8, UPC-A, UPC-E) using the device camera.
- **Container Management**: Group scanned items into containers.
- **AI Label Generation**: Automatically generates concise names and categories for containers using Google's Gemini AI.
- **PowerPoint Export**: Generates a formatted PowerPoint presentation (`.pptx`) with cutting guides for printing labels.
- **Local Storage**: Persists container data locally.

## Prerequisites

- Node.js
- npm or yarn
- Expo CLI

## Setup

1.  **Clone the repository**

    ```bash
    git clone https://github.com/Ibrahim69Shuaib/Product-Labeler.git
    cd Product-Labeler
    ```

2.  **Install dependencies**

    ```bash
    npm install
    ```

3.  **Environment Variables**

    Create a `.env` file in the root directory based on `.env.example`:

    ```bash
    cp .env.example .env
    ```

    Update the values in `.env`:
    - `EXPO_PUBLIC_GEMINI_API_KEY`: Your Google Gemini API Key.
    - `EXPO_PUBLIC_API_ENDPOINT`: The URL of your product database API.

4.  **Start the app**

    ```bash
    npx expo start
    ```

## Project Structure

- `app/`: Main application code (Expo Router).
- `app/(tabs)/product-scanner.tsx`: Main scanning and container management logic.
- `app/PowerPointGenerator.tsx`: Logic for generating PowerPoint slides.
- `components/`: Reusable UI components.
- `constants/`: App constants and theme colors.

## Technologies

- [Expo](https://expo.dev)
- [React Native](https://reactnative.dev)
- [React Native Paper](https://callstack.github.io/react-native-paper/)
- [Google Gemini API](https://ai.google.dev/)
- [PptxGenJS](https://gitbrent.github.io/PptxGenJS/)

## License

[MIT](LICENSE)
