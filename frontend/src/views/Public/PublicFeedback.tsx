import { useEffect, useState } from 'react';
import { CheckCircle2, ImagePlus, Send, X } from 'lucide-react';
import { api, ApiError, errorMessage } from '../../services';
import { ALL_LGAS } from '../../utils/lgaStats';
import { validatePublicMessage, hasErrors } from '../../validation';
import { stripMetadata } from '../../utils/stripMetadata';
import { PUBLIC_PHOTO_TYPES, MAX_PUBLIC_PHOTOS, MAX_PUBLIC_PHOTO_MB } from '../../config/evidence';
import type { PublicMessageInput, PublicProject } from '../../types';

const EMPTY: PublicMessageInput = { name: '', phone: '', email: '', lga: '', projectId: '', otherProject: '', message: '' };

interface Photo { file: File; preview: string }

/** Community feedback from visitors. It goes to the staff Community Feedback page and is never published. */
export function PublicFeedback() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [projects, setProjects] = useState<PublicProject[] | null>(null);
  const [projectsError, setProjectsError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoProblems, setPhotoProblems] = useState<string[]>([]);
  const [preparing, setPreparing] = useState(false);

  useEffect(() => {
    api.public.projects().then(setProjects).catch(e => { setProjects([]); setProjectsError(errorMessage(e)); });
  }, []);
  const inLga = projects?.filter(p => p.lga === form.lga) ?? [];

  const addPhotos = async (input: HTMLInputElement) => {
    const picked = Array.from(input.files ?? []);
    input.value = '';
    const problems: string[] = [];
    const room = MAX_PUBLIC_PHOTOS - photos.length;
    if (picked.length > room) problems.push(`You can attach up to ${MAX_PUBLIC_PHOTOS} photos.`);
    const added: Photo[] = [];
    setPreparing(true);
    for (const raw of picked.slice(0, room)) {
      if (!PUBLIC_PHOTO_TYPES.includes(raw.type)) { problems.push(`${raw.name}: use a JPG, PNG or WebP photo.`); continue; }
      // Location data must be removed before a photo leaves the phone, so an unreadable one is refused.
      const { file, stripped } = await stripMetadata(raw);
      if (!stripped) problems.push(`${raw.name}: could not be read.`);
      else if (file.size > MAX_PUBLIC_PHOTO_MB * 1024 * 1024) problems.push(`${raw.name}: larger than ${MAX_PUBLIC_PHOTO_MB} MB.`);
      else added.push({ file, preview: URL.createObjectURL(file) });
    }
    setPreparing(false);
    setPhotos(current => [...current, ...added]);
    setPhotoProblems(problems);
  };

  const removePhoto = (photo: Photo) => {
    URL.revokeObjectURL(photo.preview);
    setPhotos(current => current.filter(p => p !== photo));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validatePublicMessage(form);
    setErrors(result.errors as Record<string, string>);
    setFailure(null);
    if (hasErrors(result)) return;
    setBusy(true);
    try {
      await api.public.sendFeedback(form, photos.map(p => p.file));
      photos.forEach(p => URL.revokeObjectURL(p.preview));
      setForm(EMPTY); setPhotos([]); setPhotoProblems([]); setSent(true);
    }
    catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setErrors(err.fieldErrors);
      setFailure(errorMessage(err));
    }
    setBusy(false);
  };

  const field = (key: keyof PublicMessageInput) => ({
    id: key, value: form[key], 'aria-invalid': !!errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }),
  });
  const group = (key: keyof PublicMessageInput, label: string, control: React.ReactNode) => (
    <div className="form-group">
      <label className="form-label" htmlFor={key}>{label}</label>
      {control}
      {errors[key] && <div className="alert alert-error" role="alert" style={{ marginTop: 6 }}>{errors[key]}</div>}
    </div>
  );

  return (
    <div style={{ maxWidth: 620, margin: '0 auto' }}>
      <div className="page-header">
        <h1 className="page-title">Community Feedback</h1>
        <p className="page-subtitle">Tell us about a public project or service in your area.</p>
      </div>

      {sent ? (
        <div className="card" style={{ padding: 32, textAlign: 'center' }} role="status">
          <CheckCircle2 size={36} style={{ color: 'var(--green-500)' }} />
          <h2 style={{ fontSize: 18, margin: '12px 0 6px' }}>Thank you, your feedback has been sent.</h2>
          <p className="text-secondary" style={{ margin: '0 0 16px' }}>Our team may contact you about it.</p>
          <button className="btn btn-secondary" onClick={() => setSent(false)}>Send another</button>
        </div>
      ) : (
        <form className="card" style={{ padding: 24 }} onSubmit={submit} noValidate>
          {group('name', 'Name', <input className="form-input" autoComplete="name" maxLength={120} {...field('name')} />)}
          {group('phone', 'Phone number', <input className="form-input" type="tel" autoComplete="tel" maxLength={20} {...field('phone')} />)}
          {group('email', 'Email', <input className="form-input" type="email" autoComplete="email" maxLength={160} {...field('email')} />)}
          {group('lga', 'Local Government Area', (
            <select className="form-select" {...field('lga')}
              onChange={e => setForm({ ...form, lga: e.target.value, projectId: '', otherProject: '' })}>
              <option value="">Choose your LGA</option>
              {ALL_LGAS.map(l => <option key={l}>{l}</option>)}
            </select>
          ))}
          {form.lga && (
            <fieldset className="form-group" style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
              <legend className="form-label">Project in {form.lga}</legend>
              {!projects && <p className="form-helper">Loading projects…</p>}
              {projectsError && <div className="alert alert-error" role="alert" style={{ marginBottom: 6 }}>{projectsError}</div>}
              {projects && !projectsError && !inLga.length && <p className="form-helper" style={{ margin: '0 0 6px' }}>No projects are listed for this LGA yet.</p>}
              {projects && (
                <div style={{ display: 'grid', gap: 6, maxHeight: 280, overflowY: 'auto' }}>
                  {[...inLga.map(p => ({ id: p.id, title: p.name, detail: [p.ward, p.sector, p.currentStatus].filter(Boolean).join(' · ') })),
                    { id: 'other', title: 'A project not in this list', detail: '' }].map(o => (
                    <label key={o.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', border: `1px solid ${form.projectId === o.id ? 'var(--green-500)' : 'var(--border)'}` }}>
                      <input type="radio" name="project" checked={form.projectId === o.id} style={{ marginTop: 3 }}
                        onChange={() => { setForm({ ...form, projectId: o.id, otherProject: '' }); setErrors(({ projectId: _, ...rest }) => rest); }} />
                      <span>
                        <span style={{ display: 'block', fontWeight: 600 }}>{o.title}</span>
                        {o.detail && <span className="form-helper">{o.detail}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {errors.projectId && <div className="alert alert-error" role="alert" style={{ marginTop: 6 }}>{errors.projectId}</div>}
            </fieldset>
          )}
          {form.projectId === 'other' && group('otherProject', 'Name of the project', <input className="form-input" maxLength={160} {...field('otherProject')} />)}
          {group('message', 'Feedback', <textarea className="form-input" rows={6} maxLength={2000} {...field('message')} />)}
          <div className="form-group">
            <div className="form-label" id="photos-label">Photos (optional)</div>
            {photos.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                {photos.map(p => (
                  <div key={p.preview} style={{ position: 'relative' }}>
                    <img src={p.preview} alt={p.file.name} style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
                    <button type="button" className="btn btn-secondary btn-sm" aria-label={`Remove ${p.file.name}`}
                      onClick={() => removePhoto(p)} style={{ position: 'absolute', top: 4, right: 4, padding: 4 }}>
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {photos.length < MAX_PUBLIC_PHOTOS && (
              <label className="btn btn-secondary" style={{ cursor: 'pointer' }}>
                <ImagePlus size={15} /> {preparing ? 'Adding…' : 'Add photos'}
                <input type="file" accept={PUBLIC_PHOTO_TYPES.join(',')} multiple className="sr-only" aria-describedby="photos-label"
                  disabled={preparing} onChange={e => addPhotos(e.currentTarget)} />
              </label>
            )}
            <div className="form-helper" style={{ marginTop: 6 }}>
              Up to {MAX_PUBLIC_PHOTOS} photos, {MAX_PUBLIC_PHOTO_MB} MB each. Location data is removed. Please avoid showing people’s faces.
            </div>
            {photoProblems.map(p => <div key={p} className="field-error" role="alert">{p}</div>)}
          </div>
          <p className="form-helper" style={{ margin: '0 0 14px' }}>
            Your name and contact details are used only to follow up and are never published. Please leave out other people’s personal details.
          </p>
          {failure && <div className="alert alert-error" role="alert" style={{ marginBottom: 12 }}>{failure}</div>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', minHeight: 44 }} disabled={busy || preparing}>
            <Send size={15} /> {busy ? 'Sending…' : 'Send feedback'}
          </button>
        </form>
      )}
    </div>
  );
}
