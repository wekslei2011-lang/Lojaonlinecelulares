import React, { useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { sanitizeMediaUrl } from '../../lib/format';

interface MediaUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  accessToken: string;
  onError: (msg: string) => void;
  onSuccess?: (msg: string) => void;
  placeholder?: string;
}

async function compressImageToDataUrl(file: File, maxDimension = 960, quality = 0.8): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif' && rawDataUrl.length <= 240000) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      let compressed = canvas.toDataURL(outputType, quality);
      if (compressed.length > 260000) {
        compressed = canvas.toDataURL('image/jpeg', 0.65);
      }
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('Não foi possível processar a imagem selecionada.'));
    img.src = rawDataUrl;
  });
}

export function MediaUploader({
  label,
  value,
  onChange,
  onError,
  onSuccess,
  placeholder = 'https://... ou faça upload abaixo',
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      onError('A imagem deve ter no máximo 5MB.');
      return;
    }

    setUploading(true);
    try {
      const compressedUrl = await compressImageToDataUrl(file);
      if (compressedUrl.length > 350000) {
        onError('A imagem ficou muito pesada. Use uma imagem menor ou informe um link HTTPS.');
        return;
      }
      onChange(compressedUrl);
      onSuccess?.('Imagem carregada e otimizada com sucesso!');
    } catch (err: any) {
      onError(err?.message || 'Erro ao processar imagem.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const safePreview = sanitizeMediaUrl(value);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-blue-500"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 shrink-0 disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          <span>{uploading ? 'Processando...' : 'Upload'}</span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            title="Remover imagem"
            className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 shrink-0"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
      {safePreview && (
        <div className="w-24 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden p-1">
          <img src={safePreview} alt={label} referrerPolicy="no-referrer" className="w-full h-full object-contain" />
        </div>
      )}
    </div>
  );
}
