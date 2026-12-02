import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { LocalImage } from '../../domain/repositories/ImageStorage';
import { useCases } from '../../config/container';
import { Button } from '../components/Button';
import { PriceTag } from '../components/PriceTag';
import { TextField } from '../components/TextField';
import { colors, fonts, radius, type } from '../theme';
import { errorMessage } from '../utils';

interface Props {
  visible: boolean;
  seller: User;
  onClose: () => void;
  onCreated: (product: Product) => void;
}

export function NewProductModal({ visible, seller, onClose, onCreated }: Props) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const [photo, setPhoto] = useState<LocalImage | null>(null);
  const [useLink, setUseLink] = useState(false);
  const [loading, setLoading] = useState<'upload' | 'save' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const numericPrice = Number(price.replace(',', '.'));
  const validLink = useLink && /^https?:\/\/\S+$/.test(imageUrl.trim()) && !imageFailed;
  const previewUri = photo?.uri ?? (validLink ? imageUrl.trim() : null);

  const reset = () => {
    setName('');
    setDescription('');
    setPrice('');
    setImageUrl('');
    setPhoto(null);
    setUseLink(false);
    setError(null);
  };

  // Galería del teléfono. En iOS y Android modernos no pide permiso: usa el selector del sistema.
  const pickPhoto = async () => {
    setError(null);
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.7, // comprime y en iOS convierte a JPG
      base64: true,
    });
    if (result.canceled || !result.assets[0]) return;
    const a = result.assets[0];
    const mimeType = a.mimeType ?? 'image/jpeg';
    setPhoto({
      uri: a.uri,
      mimeType,
      fileName: a.fileName ?? 'producto.jpg',
      size: a.fileSize ?? Math.round(((a.base64?.length ?? 0) * 3) / 4),
      base64: a.base64 ?? null,
    });
    setUseLink(false);
    setImageUrl('');
  };

  const save = async () => {
    setError(null);
    try {
      let finalUrl: string | null = useLink ? imageUrl || null : null;
      if (photo) {
        setLoading('upload');
        finalUrl = await useCases.uploadProductImage.execute(seller, photo);
      }
      setLoading('save');
      const product = await useCases.createProduct.execute(seller, {
        name,
        description,
        price: numericPrice,
        imageUrl: finalUrl,
      });
      reset();
      onCreated(product);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
          <Pressable onPress={onClose} hitSlop={10} style={styles.close} accessibilityRole="button" accessibilityLabel="Cerrar">
            <Ionicons name="close" size={22} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Nuevo producto</Text>
          <View style={{ width: 40 }} />
        </View>
        <ScrollView contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
          <Pressable
            style={styles.preview}
            onPress={pickPhoto}
            accessibilityRole="button"
            accessibilityLabel={photo ? 'Cambiar foto' : 'Elegir foto de la galería'}
          >
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.previewImage} onError={() => setImageFailed(true)} />
            ) : (
              <View style={[styles.previewImage, styles.previewEmpty]}>
                <Ionicons name="images-outline" size={30} color={colors.pine} />
                <Text style={styles.previewAction}>Elegir foto de la galería</Text>
                <Text style={styles.previewHint}>JPG o PNG, hasta 5 MB</Text>
              </View>
            )}
            {photo && (
              <View style={styles.changePhoto}>
                <Ionicons name="swap-horizontal" size={14} color={colors.white} />
                <Text style={styles.changePhotoText}>Cambiar</Text>
              </View>
            )}
            {numericPrice > 0 && (
              <View style={styles.previewTag}>
                <PriceTag price={numericPrice} />
              </View>
            )}
          </Pressable>

          <View style={styles.photoRow}>
            {photo ? (
              <Pressable onPress={() => setPhoto(null)} hitSlop={8} accessibilityRole="button">
                <Text style={styles.link}>Quitar foto</Text>
              </Pressable>
            ) : (
              <Pressable onPress={() => setUseLink((v) => !v)} hitSlop={8} accessibilityRole="button">
                <Text style={styles.link}>{useLink ? 'Mejor elegir de la galería' : 'O pegar un enlace de imagen'}</Text>
              </Pressable>
            )}
          </View>

          <TextField label="Nombre" value={name} onChangeText={setName} placeholder="Bicicleta de montaña aro 29" />
          <TextField
            label="Descripción"
            value={description}
            onChangeText={setDescription}
            placeholder="Estado, qué incluye, garantía y entrega"
            multiline
            style={{ minHeight: 96, textAlignVertical: 'top' }}
            hint="Una buena descripción responde las preguntas más comunes."
          />
          <TextField label="Precio en dólares" icon="cash-outline" value={price} onChangeText={setPrice} placeholder="0.00" keyboardType="decimal-pad" />
          {useLink && !photo && (
          <TextField
            label="Enlace de la foto"
            icon="link-outline"
            value={imageUrl}
            onChangeText={(v) => {
              setImageUrl(v);
              setImageFailed(false);
            }}
            placeholder="https://"
            autoCapitalize="none"
            keyboardType="url"
            error={imageFailed ? 'No se pudo cargar la imagen de ese enlace.' : null}
          />
          )}
          {error && (
            <View style={styles.error}>
              <Ionicons name="alert-circle" size={18} color={colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}
          <Button
            label={loading === 'upload' ? 'Subiendo foto...' : 'Publicar producto'}
            onPress={save}
            loading={loading !== null}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  title: { ...type.h2, color: colors.ink },
  close: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  form: { padding: 20, gap: 18 },
  preview: { borderRadius: radius.lg, overflow: 'hidden' },
  previewImage: { width: '100%', aspectRatio: 16 / 9, backgroundColor: colors.pineSoft },
  previewEmpty: { alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#B9CBC1', borderRadius: radius.lg },
  previewHint: { ...type.small, color: colors.muted },
  previewAction: { ...type.label, color: colors.pine },
  changePhoto: {
    position: 'absolute',
    right: 12,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(18, 52, 42, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
  },
  changePhotoText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  photoRow: { flexDirection: 'row', justifyContent: 'center', marginTop: -6 },
  link: { ...type.label, color: colors.pine, textDecorationLine: 'underline' },
  previewTag: { position: 'absolute', left: 14, bottom: 14 },
  error: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.dangerSoft, padding: 12, borderRadius: radius.sm },
  errorText: { ...type.body, fontSize: 14, color: colors.danger, flex: 1 },
});
