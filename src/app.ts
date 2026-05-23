import "../styles.css";
import { generateImageWithAI } from "./apiClient";
import { clearElement } from "./cleanup";
import { createCameraScreen, type CameraScreenController } from "./cameraScreen";
import { createHomeScreen } from "./homeScreen";
import {
  showErrorState,
  showProcessingState,
  showResultState,
  showStyleSelectionState,
} from "./postPhotoScreen";
import { AI_STYLES } from "./styleSelector";
import { clearSessionStorage, loadCapturedPhoto, saveCapturedPhoto, saveGeneratedResult } from "./storage";
import type { AIStyle, AppScreen, CapturedPhoto, GeneratedImageResult } from "./types";

type AppModel = {
  screen: AppScreen;
  capturedPhoto?: CapturedPhoto;
  selectedStyle: AIStyle;
  result?: GeneratedImageResult;
  errorMessage?: string;
  isProcessing: boolean;
};

const app = document.querySelector<HTMLElement>("#app");

if (!app) {
  throw new Error("Elemento principal do aplicativo não foi encontrado.");
}

const rootElement: HTMLElement = app;

const model: AppModel = {
  screen: "home",
  capturedPhoto: loadCapturedPhoto(),
  selectedStyle: AI_STYLES[0],
  isProcessing: false,
};

let cameraController: CameraScreenController | undefined;
let processingController: { stop: () => void } | undefined;

showHome();

function showHome(): void {
  model.screen = "home";
  model.errorMessage = undefined;
  cameraController?.stop();
  cameraController = undefined;
  render(createHomeScreen({ onStart: showCamera }));
}

function showCamera(): void {
  model.screen = "camera";
  processingController?.stop();
  processingController = undefined;

  cameraController = createCameraScreen({
    onBack: showHome,
    onCapture: (photo) => {
      model.capturedPhoto = photo;
      model.result = undefined;
      saveCapturedPhoto(photo);
      showStyleSelection();
    },
  });

  render(cameraController.element);
}

function showStyleSelection(): void {
  if (!model.capturedPhoto) {
    showCamera();
    return;
  }

  model.screen = "style-selection";
  model.errorMessage = undefined;
  model.isProcessing = false;
  processingController?.stop();
  processingController = undefined;

  render(
    showStyleSelectionState({
      photo: model.capturedPhoto,
      selectedStyle: model.selectedStyle,
      onSelectStyle: (style) => {
        model.selectedStyle = style;
        showStyleSelection();
      },
      onGenerate: () => void generateCurrentPhoto(),
      onRetake: startNewPhoto,
    }),
  );
}

async function generateCurrentPhoto(): Promise<void> {
  if (!model.capturedPhoto || model.isProcessing) return;

  model.screen = "processing";
  model.isProcessing = true;
  const processing = showProcessingState(model.selectedStyle);
  processingController = processing;
  render(processing.element);

  try {
    const result = await generateImageWithAI(model.capturedPhoto, model.selectedStyle);
    model.result = result;
    saveGeneratedResult(result);
    showResult(result);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível gerar sua imagem agora. Tente novamente.";
    showError(message);
  } finally {
    model.isProcessing = false;
    processingController?.stop();
    processingController = undefined;
  }
}

function showResult(result = model.result): void {
  if (!result) {
    showError("Nenhuma imagem gerada foi encontrada.");
    return;
  }

  model.screen = "result";
  model.result = result;
  render(
    showResultState({
      result,
      onNewPhoto: startNewPhoto,
      onChooseAnotherStyle: showStyleSelection,
      onPrint: () => window.print(),
    }),
  );
}

function showError(message: string): void {
  model.screen = "error";
  model.errorMessage = message;
  render(
    showErrorState({
      message,
      onTryAgain: () => void generateCurrentPhoto(),
      onRetake: startNewPhoto,
    }),
  );
}

function startNewPhoto(): void {
  clearSessionStorage();
  model.capturedPhoto = undefined;
  model.result = undefined;
  model.errorMessage = undefined;
  model.selectedStyle = AI_STYLES[0];
  showCamera();
}

function render(element: HTMLElement): void {
  clearElement(rootElement);
  rootElement.append(element);
}
