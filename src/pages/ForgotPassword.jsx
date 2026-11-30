import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';
import Alert from '../components/Alert';
import { authApi } from '../api/authApi';
import { getErrorMessage } from '../utils/getErrorMessage';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [alert, setAlert] = useState(null); // { type, message }
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert(null);
    setIsSubmitting(true);

    try {
      const { data } = await authApi.forgotPassword({ email });
      setAlert({ type: 'success', message: data.message });
      setEmail('');
    } catch (err) {
      setAlert({ type: 'error', message: getErrorMessage(err) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      tagline={{
        heading: 'Forgot your password?',
        body: "No worries. Enter the email linked to your account and we'll send you a link to reset it.",
      }}
      title="Reset your password"
      subtitle="We'll email you a reset link"
      footer={<Link to="/login">Back to log in</Link>}
    >
      <Alert message={alert?.message} type={alert?.type} />

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email address</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn-primary" disabled={isSubmitting}>
          {isSubmitting ? 'Sending...' : 'Send Reset Link'}
        </button>
      </form>
    </AuthLayout>
  );
}
