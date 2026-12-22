import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

import { isSupabaseConfigured } from './supabase';
import * as ImagePicker from 'expo-image-picker';

import {
  ImageManipulator,
  SaveFormat,
} from 'expo-image-manipulator';

// ==========================================
// CONFIGURACOES
// ==========================================

export const MIN_PHOTOS = 2;
export const MAX_PHOTOS = 6;

// Na demonstração web as fotos ficam no localStorage (cerca de 5 MB no
// total, em base64), então precisam ser menores do que no servidor.
const IN_LOCAL_STORAGE = Platform.OS === 'web' && !isSupabaseConfigured;
const MAX_FILE_SIZE = IN_LOCAL_STORAGE ? 450 * 1024 : 3 * 1024 * 1024;
const MAX_DIMENSION = IN_LOCAL_STORAGE ? 900 : 1440;

export type PhotoSource = 'gallery' | 'camera';

export interface LocalProfilePhoto {
  id: string;
  uri: string;
  width: number;
  height: number;
  size: number;
  mimeType: 'image/jpeg';
}

// ==========================================
// IDENTIFICADOR LOCAL
// ==========================================

function createPhotoId(): string {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 12)
  );
}

// ==========================================
// TAMANHO DO ARQUIVO
// ==========================================

async function getFileSize(
  uri: string
): Promise<number> {
  if (Platform.OS === 'web') {
    const response = await fetch(uri);

    if (!response.ok) {
      throw new Error(
        'Não foi possível ler a imagem.'
      );
    }

    const blob = await response.blob();

    return blob.size;
  }

  const file = new File(uri);

  if (!file.exists) {
    throw new Error(
      'Arquivo de imagem não encontrado.'
    );
  }

  return file.size;
}

// ==========================================
// PROCESSAMENTO DE IMAGEM
// ==========================================

async function processPhoto(
  asset: ImagePicker.ImagePickerAsset
): Promise<LocalProfilePhoto> {
  if (
    !asset.uri ||
    asset.width <= 0 ||
    asset.height <= 0
  ) {
    throw new Error('Imagem inválida.');
  }

  const context = ImageManipulator.manipulate(
    asset.uri
  );

  const largestDimension = Math.max(
    asset.width,
    asset.height
  );

  // Só uma dimensão: na web, passar `null` na outra vira tamanho zero.
  if (largestDimension > MAX_DIMENSION) {
    if (asset.width >= asset.height) {
      context.resize({ width: MAX_DIMENSION });
    } else {
      context.resize({ height: MAX_DIMENSION });
    }
  }

  const renderedImage = await context.renderAsync();

  const qualities = [0.85, 0.70, 0.55, 0.40];

  for (const quality of qualities) {
    const result = await renderedImage.saveAsync({
      compress: quality,
      format: SaveFormat.JPEG,
      base64: false,
    });

    const size = await getFileSize(result.uri);

    if (size > 0 && size <= MAX_FILE_SIZE) {
      return {
        id: createPhotoId(),
        uri: result.uri,
        width: result.width,
        height: result.height,
        size,
        mimeType: 'image/jpeg',
      };
    }

    await releaseLocalPhoto(result.uri);
  }

  throw new Error(
    'Não foi possível reduzir o tamanho da imagem. Tente outra foto.'
  );
}

// ==========================================
// SELECIONAR FOTO
// ==========================================

export async function selectProfilePhoto(
  source: PhotoSource
): Promise<LocalProfilePhoto | null> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    allowsEditing: false,
    allowsMultipleSelection: false,
    quality: 1,
    exif: false,
    base64: false,
  };

  let result: ImagePicker.ImagePickerResult;

  if (source === 'camera') {
    if (Platform.OS !== 'web') {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        throw new Error(
          'Permita o acesso à câmera nas configurações do dispositivo.'
        );
      }
    }

    result =
      await ImagePicker.launchCameraAsync(options);
  } else {
    result =
      await ImagePicker.launchImageLibraryAsync(
        options
      );
  }

  if (result.canceled) {
    return null;
  }

  const asset = result.assets?.[0];

  if (!asset) {
    throw new Error(
      'Nenhuma imagem foi selecionada.'
    );
  }

  return processPhoto(asset);
}

// ==========================================
// VALIDAR QUANTIDADE
// ==========================================

export function validateProfilePhotos(
  photos: LocalProfilePhoto[]
): boolean {
  return (
    photos.length >= MIN_PHOTOS &&
    photos.length <= MAX_PHOTOS &&
    photos.every(
      (photo) =>
        photo.uri.length > 0 &&
        photo.size > 0 &&
        photo.size <= MAX_FILE_SIZE
    )
  );
}

// ==========================================
// DEFINIR FOTO PRINCIPAL
// ==========================================

export function setMainProfilePhoto(
  photos: LocalProfilePhoto[],
  photoId: string
): LocalProfilePhoto[] {
  const selected = photos.find(
    (photo) => photo.id === photoId
  );

  if (!selected) {
    return photos;
  }

  return [
    selected,
    ...photos.filter(
      (photo) => photo.id !== photoId
    ),
  ];
}

// ==========================================
// REORGANIZAR FOTOS
// ==========================================

export function moveProfilePhoto(
  photos: LocalProfilePhoto[],
  from: number,
  to: number
): LocalProfilePhoto[] {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= photos.length ||
    to >= photos.length ||
    from === to
  ) {
    return photos;
  }

  const updated = [...photos];

  const [photo] = updated.splice(from, 1);

  updated.splice(to, 0, photo);

  return updated;
}

// ==========================================
// LIBERAR ARQUIVO TEMPORARIO
// ==========================================

export async function releaseLocalPhoto(
  uri: string
): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (uri.startsWith('blob:')) {
        URL.revokeObjectURL(uri);
      }

      return;
    }

    const file = new File(uri);

    if (file.exists) {
      file.delete();
    }
  } catch {
    // Uma falha na limpeza nao deve
    // interromper o cadastro.
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () =>
      reject(new Error('Não foi possível ler a imagem.'));
    reader.readAsDataURL(blob);
  });
}

// ==========================================
// PERSISTIR FOTO NO APARELHO
// ==========================================

/**
 * Copia a foto processada (que nasce em cache temporário) para a pasta
 * de documentos do app, para ela sobreviver ao fechar o aplicativo na
 * Fase 1. Na web não há pasta de documentos, e a URI `blob:` deixa de
 * valer ao recarregar a página: a foto vira uma data URL, que é salva
 * junto com o perfil.
 */
export async function persistProfilePhoto(
  photo: LocalProfilePhoto
): Promise<LocalProfilePhoto> {
  if (Platform.OS === 'web') {
    const response = await fetch(photo.uri);
    const uri = await blobToDataUrl(await response.blob());
    await releaseLocalPhoto(photo.uri);
    return { ...photo, uri };
  }

  const directory = new Directory(Paths.document, 'profile-photos');

  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }

  const destination = new File(directory, `${photo.id}.jpg`);

  if (!destination.exists) {
    await new File(photo.uri).copy(destination);
  }

  return { ...photo, uri: destination.uri };
}
