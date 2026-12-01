import { useState } from 'react';
import { normalizeRosterInput, ROSTER_DESCRIPTION_MAX, ROSTER_NAME_MAX } from '../services/rosters';

// Reusable create/edit form for a roster. The parent decides what "save" does.
export default function RosterForm({ roster, onSave, onCancel }) {
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const { values, errors: problems } = normalizeRosterInput({
      name: fields.get('name'), description: fields.get('description'),
    });
    setErrors(problems);
    setError('');
    if (Object.keys(problems).length) return;

    setSaving(true);
    try {
      await onSave(values);
      if (!roster) form.reset(); // a created roster should not stay in the "create" form
    } catch (failure) {
      setError(failure.message || 'Could not save your roster.');
    } finally {
      setSaving(false);
    }
  }

  return <form className="player-form roster-panel" onSubmit={submit} noValidate aria-busy={saving}>
    <fieldset disabled={saving}>
      <legend className="form-legend">{roster ? 'Edit roster' : 'Create a roster'}</legend>
      <div className="roster-fields">
        <div className="form-field">
          <label htmlFor="roster-name">Name</label>
          <input id="roster-name" name="name" defaultValue={roster?.name} maxLength={ROSTER_NAME_MAX} required
            aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'roster-name-error' : undefined} />
          {errors.name && <p className="field-error" id="roster-name-error" role="alert">{errors.name}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="roster-description">Description (optional)</label>
          <textarea id="roster-description" name="description" defaultValue={roster?.description ?? ''}
            maxLength={ROSTER_DESCRIPTION_MAX} rows={3} aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? 'roster-description-error' : undefined} />
          {errors.description && <p className="field-error" id="roster-description-error" role="alert">{errors.description}</p>}
        </div>
      </div>
      {error && <p className="form-feedback form-error" role="alert">{error}</p>}
      <div className="player-form-actions">
        <button className="button" type="submit">{saving ? 'Saving…' : roster ? 'Save changes' : 'Create roster'}</button>
        {onCancel && <button className="directory-reset" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </fieldset>
  </form>;
}
