import { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, Alert } from 'react-native';
import BottomSheet, { BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/theme';

interface UploadFABProps {
  onUploadFile: () => void;
  onUploadPhoto: () => void;
  onCreateFolder: (name: string) => void;
}

export function UploadFAB({ onUploadFile, onUploadPhoto, onCreateFolder }: UploadFABProps) {
  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ['35%'], []);
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [folderName, setFolderName] = useState('');

  const openSheet = () => sheetRef.current?.expand();
  const closeSheet = () => {
    sheetRef.current?.close();
    setShowFolderInput(false);
    setFolderName('');
  };

  const renderBackdrop = useCallback(
    (props: React.ComponentProps<typeof BottomSheetBackdrop>) => (
      <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    []
  );

  const handleCreateFolder = () => {
    if (!folderName.trim()) {
      Alert.alert('Error', 'Enter a folder name');
      return;
    }
    onCreateFolder(folderName.trim());
    closeSheet();
  };

  return (
    <>
      <Pressable
        onPress={openSheet}
        style={{
          position: 'absolute',
          bottom: 24,
          right: 24,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colors.accent,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
        }}
      >
        <Ionicons name="add" size={28} color={colors.textPrimary} />
      </Pressable>

      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: colors.surface }}
        handleIndicatorStyle={{ backgroundColor: colors.textSecondary }}
      >
        <BottomSheetView style={{ padding: 20, gap: 12 }}>
          {showFolderInput ? (
            <>
              <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                New Folder
              </Text>
              <TextInput
                value={folderName}
                onChangeText={setFolderName}
                placeholder="Folder name"
                placeholderTextColor={colors.textSecondary}
                autoFocus
                style={{
                  backgroundColor: colors.background,
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: 10,
                  padding: 14,
                  color: colors.textPrimary,
                  fontSize: 16,
                }}
              />
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Pressable
                  onPress={() => setShowFolderInput(false)}
                  style={{
                    flex: 1,
                    padding: 14,
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={handleCreateFolder}
                  style={{
                    flex: 1,
                    padding: 14,
                    borderRadius: 10,
                    backgroundColor: colors.accent,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>Create</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <Text style={{ color: colors.textPrimary, fontSize: 18, fontWeight: '700' }}>
                Upload
              </Text>
              <Pressable
                onPress={() => {
                  closeSheet();
                  onUploadFile();
                }}
                style={optionStyle}
              >
                <Ionicons name="document-outline" size={22} color={colors.accent} />
                <Text style={optionTextStyle}>Upload File</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  closeSheet();
                  onUploadPhoto();
                }}
                style={optionStyle}
              >
                <Ionicons name="image-outline" size={22} color={colors.accent} />
                <Text style={optionTextStyle}>Upload Photo</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowFolderInput(true)}
                style={optionStyle}
              >
                <Ionicons name="folder-outline" size={22} color={colors.accent} />
                <Text style={optionTextStyle}>New Folder</Text>
              </Pressable>
            </>
          )}
        </BottomSheetView>
      </BottomSheet>
    </>
  );
}

const optionStyle = {
  flexDirection: 'row' as const,
  alignItems: 'center' as const,
  gap: 12,
  padding: 14,
  backgroundColor: colors.background,
  borderRadius: 10,
  borderWidth: 1,
  borderColor: colors.border,
};

const optionTextStyle = {
  color: colors.textPrimary,
  fontSize: 16,
  fontWeight: '500' as const,
};
