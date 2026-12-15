import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import PasswordField from '../components/PasswordField';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getErrorMessage(error) {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) return 'We couldn’t reach MountainMate. Check your connection and try again.';
  return 'We couldn’t create your account. Please try again.';
}

export default function RegisterPage() {
  const { register, isLoading: sessionLoading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', city: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
    setError('');
  }

  function validate() {
    const errors = {};
    const email = form.email.trim();
    const passwordBytes = new TextEncoder().encode(form.password).length;
    if (!form.name.trim() || form.name.trim().length > 50) errors.name = 'Enter your name (up to 50 characters).';
    if (!emailPattern.test(email) || email.length > 60) errors.email = 'Enter a valid email address.';
    if ([...form.password].length < 8 || passwordBytes > 72) errors.password = 'Use at least 8 characters and no more than 72 UTF-8 bytes.';
    if (form.confirmPassword !== form.password) errors.confirmPassword = 'Passwords do not match.';
    if (form.phone.length > 20) errors.phone = 'Phone number must be 20 characters or fewer.';
    if (form.city.trim().length > 50) errors.city = 'City must be 50 characters or fewer.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        city: form.city.trim(),
      });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-form-panel auth-form-panel--register">
      <div className="form-eyebrow"><span /> YOUR JOURNEY STARTS HERE</div>
      <h1>Find your <em>way north.</em></h1>
      <p className="form-intro">Create your account and travel at your own pace.</p>
      <form className="auth-form register-form" onSubmit={handleSubmit} noValidate>
        {error && <div className="form-alert field-span-two" role="alert">{error}</div>}
        <div className="field-group field-span-two">
          <label htmlFor="register-name">Full name</label>
          <input id="register-name" name="name" value={form.name} onChange={updateField} autoComplete="name" placeholder="Your full name" required maxLength={50} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? 'register-name-error' : undefined} />
          {fieldErrors.name && <span className="field-error" id="register-name-error">{fieldErrors.name}</span>}
        </div>
        <div className="field-group field-span-two">
          <label htmlFor="register-email">Email address</label>
          <input id="register-email" name="email" type="email" value={form.email} onChange={updateField} autoComplete="email" placeholder="you@example.com" required maxLength={60} aria-invalid={Boolean(fieldErrors.email)} aria-describedby={fieldErrors.email ? 'register-email-error' : undefined} />
          {fieldErrors.email && <span className="field-error" id="register-email-error">{fieldErrors.email}</span>}
        </div>
        <PasswordField id="register-password" name="password" label="Password" value={form.password} onChange={updateField} autoComplete="new-password" error={fieldErrors.password} hint="At least 8 characters" />
        <PasswordField id="register-confirmPassword" name="confirmPassword" label="Confirm password" value={form.confirmPassword} onChange={updateField} autoComplete="new-password" error={fieldErrors.confirmPassword} />
        <div className="field-group">
          <label htmlFor="register-phone">Phone <span className="optional-label">OPTIONAL</span></label>
          <input id="register-phone" name="phone" type="tel" value={form.phone} onChange={updateField} autoComplete="tel" placeholder="0300 1234567" maxLength={20} aria-invalid={Boolean(fieldErrors.phone)} aria-describedby={fieldErrors.phone ? 'register-phone-error' : undefined} />
          {fieldErrors.phone && <span className="field-error" id="register-phone-error">{fieldErrors.phone}</span>}
        </div>
        <div className="field-group">
          <label htmlFor="register-city">City <span className="optional-label">OPTIONAL</span></label>
          <input id="register-city" name="city" value={form.city} onChange={updateField} autoComplete="address-level2" placeholder="e.g. Lahore" maxLength={50} aria-invalid={Boolean(fieldErrors.city)} aria-describedby={fieldErrors.city ? 'register-city-error' : undefined} />
          {fieldErrors.city && <span className="field-error" id="register-city-error">{fieldErrors.city}</span>}
        </div>
        <button className="button-primary auth-submit field-span-two" type="submit" disabled={isSubmitting || sessionLoading}>
          {isSubmitting ? <><LoaderCircle className="button-spinner" size={18} /> Creating your account…</> : <>Create account <ArrowRight size={17} /></>}
        </button>
      </form>
      <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
    </div>
  );
}
