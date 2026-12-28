import { FileText, Globe, Loader2, Sparkles, Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArcadeButton } from '../../components/ui/ArcadeButton';
import { ArcadeDropdown, type DropdownItem } from '../../components/ui/ArcadeDropdown';
import { ArcadeModal } from '../../components/ui/ArcadeModal';
import { LANGUAGES } from '../../config/constants';
import {
  notesApi,
  type NotesContentType,
  type ParseNotesResponse,
} from '../../services/api/notesApi';
import type { SupportedLang } from '../../types';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

const CONTENT_TYPE_ITEMS: DropdownItem<NotesContentType>[] = [
  {
    value: 'mixed',
    label: 'Mixed Notes / Slides',
    description: 'Diagrams, lecture slides, or printed + handwritten mix',
  },
  {
    value: 'handwritten',
    label: 'Handwritten Pages',
    description: 'Notebook photos, whiteboard snaps, pen-on-paper notes',
  },
  {
    value: 'printed',
    label: 'Printed Textbook / PDF',
    description: 'Clean printed sheets, study guides, syllabus PDFs',
  },
];

const LANG_ITEMS: DropdownItem<SupportedLang>[] = LANGUAGES.map((l) => ({
  value: l.code,
  label: l.label,
  shortLabel: l.shortLabel,
}));

interface NotesUploadModalProps {
  open: boolean;
  defaultLang: SupportedLang;
  onClose: () => void;
  onCreated: (result: ParseNotesResponse) => void;
}

export function NotesUploadModal({
  open,
  defaultLang,
  onClose,
  onCreated,
}: NotesUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<SupportedLang>(defaultLang);
  const [contentType, setContentType] = useState<NotesContentType>('mixed');
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const pickFile = (candidate: File | null | undefined) => {
    setError(null);
    if (!candidate) return;
    if (!ACCEPTED_MIMES.has(candidate.type)) {
      setError('Please pick a PDF, JPG, or PNG file.');
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setError('File is larger than 10 MB. Try a shorter PDF (1–5 pages) or a compressed photo.');
      return;
    }
    setFile(candidate);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    pickFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = async () => {
    if (!file || parsing) return;
    setError(null);
    setParsing(true);
    try {
      const res = await notesApi.parseNotes({ file, language, contentType });
      setFile(null);
      onCreated(res);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not turn those notes into a Learning Path. Please try a clearer page.'
      );
    } finally {
      setParsing(false);
    }
  };

  return (
    <ArcadeModal
      open={open}
      onClose={() => {
        if (!parsing) onClose();
      }}
      title="Study My Notes"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <p className="text-sm font-medium text-[#333]">
          Upload a PDF or photo of your lecture slides, textbook page, or handwritten notebook.
          <strong className="font-extrabold text-[#111]"> Sarvam Vision</strong> digitizes it and
          builds a personal 4–6 module Learning Path with Briefs, Games, and Quizzes.
        </p>

        {/* Dropzone / File Picker */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => !parsing && inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (!parsing && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-[2.5px] border-dashed border-[#111] p-6 text-center transition cursor-pointer ${
            dragging ? 'bg-[#FFE866]' : file ? 'bg-[#A7F3D0]/50' : 'bg-[#FFFDF5] hover:bg-[#FFE866]/30'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf,image/jpeg,image/png"
            onChange={handleFileChange}
            disabled={parsing}
            className="hidden"
          />
          {file ? (
            <>
              <FileText className="h-7 w-7 text-[#111]" />
              <p className="font-display text-sm font-extrabold break-all">{file.name}</p>
              <p className="font-mono text-xs font-bold text-[#444]">
                {(file.size / 1024 / 1024).toFixed(2)} MB · Tap to change file
              </p>
            </>
          ) : (
            <>
              <Upload className="h-7 w-7 text-[#111]" />
              <p className="font-display text-sm font-extrabold">
                Drop a PDF, JPG, or PNG here — or tap to browse
              </p>
              <p className="font-mono text-[11px] font-bold text-[#555]">
                Up to 10 MB · Best with 1–5 clear pages
              </p>
            </>
          )}
        </div>

        {/* Custom ArcadeDropdown pickers (never raw <select>) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <span className="block font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#555]">
              Notes Language
            </span>
            <ArcadeDropdown
              value={language}
              items={LANG_ITEMS}
              onChange={setLanguage}
              ariaLabel="Notes language"
              icon={<Globe className="h-4 w-4" />}
              triggerTone="white"
              fullWidth
              menuWidthClass="w-64"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block font-mono text-[11px] font-extrabold uppercase tracking-wider text-[#555]">
              Page Style
            </span>
            <ArcadeDropdown
              value={contentType}
              items={CONTENT_TYPE_ITEMS}
              onChange={setContentType}
              ariaLabel="Notes page style"
              triggerTone="lavender"
              fullWidth
              menuWidthClass="w-64"
            />
          </div>
        </div>

        {parsing && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-xl border-2 border-[#111] bg-[#FFE866] px-3.5 py-2.5 text-xs font-bold"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            <span>
              Reading your notes with Sarvam Vision &amp; building your personal Learning Path…
              (usually 10–25s)
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border-2 border-[#111] bg-[#FFE1D9] px-3.5 py-2.5 text-xs font-bold text-[#991B1B]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <ArcadeButton type="button" variant="white" onClick={onClose} disabled={parsing}>
            Cancel
          </ArcadeButton>
          <ArcadeButton
            type="button"
            variant="ink"
            onClick={() => void handleSubmit()}
            disabled={!file || parsing}
          >
            {parsing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Building Path…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Build My Learning Path →
              </>
            )}
          </ArcadeButton>
        </div>
      </div>
    </ArcadeModal>
  );
}
