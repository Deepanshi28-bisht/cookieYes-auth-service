import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/Alert';
import PasswordInput from '../components/PasswordInput';
import { authApi } from '../api/authApi';
import { getErrorMessage } from '../utils/getErrorMessage';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [alert, setAlert] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);

    if (form.password !== form.confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match' });
      return;
    }

    setIsSubmitting(true);
    try {
      const { data } = await authApi.resetPassword(token, { password: form.password });
      setAlert({ type: 'success', message: `${data.message}. Redirecting to log in...` });
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setAlert({ type: 'error', message: getErrorMessage(err) });
      setIsSubmitting(false);
    }
  };

  const missingToken = !token;

  return (
    <AuthLayout
      tagline={{
        heading: 'Almost there.',
        body: 'Choose a new password for your account to finish resetting access.',
      }}
      title="Set a new password"
      subtitle="Make sure it's at least 8 characters"
      footer={<Link to="/login">Back to log in</Link>}
    >
      {missingToken ? (
        <Alert message="This reset link is missing its token. Please request a new one." />
      ) : (
        <>
          <Alert message={alert?.message} type={alert?.type} />

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="password">New password</label>
              <PasswordInput
                id="password"
                name="password"
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                minLength={8}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirm new password</label>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange}
                minLength={8}
                required
              />
            </div>

            <button type="submit" className="btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
