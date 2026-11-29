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

export function MediaUploader({
  label,
  value,
  onChange,
  accessToken,
  onError,
  onSuccess,
  placeholder = 'https://... ou faça upload abaixo',
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      onError('A imagem deve ter no máximo 4MB.');
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ dataUrl, fileName: file.name }),
      });

      const json = await res.json();
      if (!res.ok) {
        onError(json.error || 'Erro ao enviar imagem para o Storage do Supabase.');
      } else {
        onChange(json.url);
        onSuccess?.('Imagem enviada para o Supabase Storage!');
      }
    } catch {
      onError('Erro de rede ao enviar imagem.');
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
          accept="image/png,image/jpeg,image/webp,image/gif,image/x-icon"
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
          <span>{uploading ? 'Enviando...' : 'Upload'}</span>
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
