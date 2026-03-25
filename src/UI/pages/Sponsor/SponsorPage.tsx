import { useState, useEffect, useRef } from "react";
import { ButtonContained } from "../../components";
import { apiUrl } from "../../api/api";

export const SponsorPage = () => {
  const [sponsorUrl, setSponsorUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSponsor = () => {
    fetch(`${apiUrl}/sponsor`)
      .then((res) => {
        if (res.ok) {
          setSponsorUrl(`${apiUrl}/sponsor?t=${Date.now()}`);
        } else {
          setSponsorUrl(null);
        }
      })
      .catch(() => setSponsorUrl(null));
  };

  useEffect(() => {
    loadSponsor();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("logo", file);
    try {
      await fetch(`${apiUrl}/sponsor`, { method: "POST", body: formData });
      loadSponsor();
    } catch (err) {
      console.error("Upload failed:", err);
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemove = async () => {
    await fetch(`${apiUrl}/sponsor`, { method: "DELETE" });
    setSponsorUrl(null);
  };

  return (
    <div className="flex flex-col gap-6 overflow-y-auto">
      <h2 className="border-b border-border pb-2 font-bold">Sponsor</h2>
      <div className="container flex flex-col gap-6 overflow-y-auto">
        <div className="rounded-lg bg-background-secondary p-6 shadow-md">
          <h2 className="mb-2 text-xl font-semibold">Logo do Sponsor</h2>
          <p className="mb-4 text-sm text-gray-400">
            Envie uma imagem para exibir como sponsor na HUD.
          </p>

          {sponsorUrl && (
            <div className="mb-4 flex items-center gap-4">
              <div className="flex h-20 w-56 items-center justify-center rounded bg-black/50 p-3">
                <img
                  src={sponsorUrl}
                  alt="Sponsor"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <ButtonContained onClick={handleRemove}>
                Remover
              </ButtonContained>
            </div>
          )}

          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUpload}
              className="text-sm text-gray-400 file:mr-3 file:rounded file:border-0 file:bg-blue-600 file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-blue-500"
            />
            {uploading && <span className="text-sm text-gray-400">Enviando...</span>}
          </div>

          {!sponsorUrl && (
            <p className="mt-4 text-sm text-gray-500">
              Nenhuma imagem enviada. A área de sponsor na HUD ficará oculta.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SponsorPage;
