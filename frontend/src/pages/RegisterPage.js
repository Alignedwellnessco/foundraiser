import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Leaf, Envelope, Lock, User, Buildings, TextAlignLeft, Phone, GoogleLogo, UserPlus } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { useAuth } from '../context/AuthContext';

function formatApiErrorDetail(detail) {
  if (detail == null) return 'Something went wrong. Please try again.';
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map(e => (e && typeof e.msg === 'string' ? e.msg : JSON.stringify(e))).filter(Boolean).join(' ');
  }
  if (detail && typeof detail.msg === 'string') return detail.msg;
  return String(detail);
}

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    organization_name: '',
    cause_description: '',
    phone: '',
    referral_code: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Check for referral code in URL
  useEffect(() => {
    const refCode = searchParams.get('ref');
    if (refCode) {
      setFormData(prev => ({ ...prev, referral_code: refCode.toUpperCase() }));
    }
  }, [searchParams]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      await register(formData);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(formatApiErrorDetail(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background-base flex">
      {/* Left side - Image */}
      <div className="hidden lg:block flex-1 relative">
        <img 
          src="https://images.pexels.com/photos/4971796/pexels-photo-4971796.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Wellness community"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/50" />
      </div>

      {/* Right side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <motion.div 
          className="w-full max-w-md py-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Link to="/" className="flex items-center gap-2 mb-8">
            <Leaf className="w-8 h-8 text-brand-primary" weight="duotone" />
            <span className="font-heading font-bold text-xl text-brand-primary">Livegood Fundraisers</span>
          </Link>

          <h1 className="font-heading text-3xl font-bold text-text-main tracking-tight mb-2">
            Register Your Cause
          </h1>
          <p className="text-text-muted mb-8">
            Join our community of fundraisers making a difference
          </p>

          {error && (
            <div className="bg-status-error/10 border border-status-error/20 text-status-error px-4 py-3 rounded-md mb-6" data-testid="register-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name" className="text-sm font-medium text-text-main mb-1.5">
                  Your Name
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className="pl-10 bg-background-surface-alt border-borders-subtle"
                    required
                    data-testid="register-name-input"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="phone" className="text-sm font-medium text-text-main mb-1.5">
                  Phone (Optional)
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <Input
                    id="phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+1 234 567 8900"
                    className="pl-10 bg-background-surface-alt border-borders-subtle"
                    data-testid="register-phone-input"
                  />
                </div>
              </div>
            </div>

            <div>
              <Label htmlFor="email" className="text-sm font-medium text-text-main mb-1.5">
                Email Address
              </Label>
              <div className="relative">
                <Envelope className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  className="pl-10 bg-background-surface-alt border-borders-subtle"
                  required
                  data-testid="register-email-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password" className="text-sm font-medium text-text-main mb-1.5">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a strong password"
                  className="pl-10 bg-background-surface-alt border-borders-subtle"
                  required
                  minLength={6}
                  data-testid="register-password-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="organization_name" className="text-sm font-medium text-text-main mb-1.5">
                Organization Name
              </Label>
              <div className="relative">
                <Buildings className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  id="organization_name"
                  name="organization_name"
                  type="text"
                  value={formData.organization_name}
                  onChange={handleChange}
                  placeholder="Your School, Charity, Team..."
                  className="pl-10 bg-background-surface-alt border-borders-subtle"
                  required
                  data-testid="register-org-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="cause_description" className="text-sm font-medium text-text-main mb-1.5">
                Describe Your Cause
              </Label>
              <div className="relative">
                <TextAlignLeft className="absolute left-3 top-3 w-5 h-5 text-text-muted" />
                <Textarea
                  id="cause_description"
                  name="cause_description"
                  value={formData.cause_description}
                  onChange={handleChange}
                  placeholder="Tell us about your fundraising goals..."
                  className="pl-10 bg-background-surface-alt border-borders-subtle min-h-[100px]"
                  required
                  data-testid="register-cause-input"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="referral_code" className="text-sm font-medium text-text-main mb-1.5">
                Referral Code (Optional)
              </Label>
              <div className="relative">
                <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  id="referral_code"
                  name="referral_code"
                  type="text"
                  value={formData.referral_code}
                  onChange={(e) => setFormData({ ...formData, referral_code: e.target.value.toUpperCase() })}
                  placeholder="Enter referral code if you have one"
                  className="pl-10 bg-background-surface-alt border-borders-subtle uppercase"
                  data-testid="register-referral-input"
                />
              </div>
              <p className="text-xs text-text-muted mt-1">Were you referred by another fundraiser?</p>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-brand-accent hover:bg-brand-accent-hover text-white py-3"
              data-testid="register-submit-btn"
            >
              {loading ? 'Creating Account...' : 'Register as Fundraiser'}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-borders-subtle"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-background-base text-text-muted">Or continue with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={loginWithGoogle}
            className="w-full border-borders-subtle hover:bg-background-surface-alt"
            data-testid="google-register-btn"
          >
            <GoogleLogo weight="bold" className="w-5 h-5 mr-2" />
            Sign up with Google
          </Button>

          <p className="text-center text-text-muted mt-6 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-accent hover:underline font-medium">
              Sign In
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
