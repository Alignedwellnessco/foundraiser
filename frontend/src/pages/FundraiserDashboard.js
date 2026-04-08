import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Leaf, SignOut, House, ChartLine, Gear, User, 
  CurrencyDollar, Clock, CheckCircle, XCircle,
  ChartLineUp, Buildings, Users, Copy, Share
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function FundraiserDashboard() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [earnings, setEarnings] = useState([]);
  const [referralStats, setReferralStats] = useState(null);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState({
    name: '',
    organization_name: '',
    cause_description: '',
    phone: ''
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (user) {
      fetchData();
      setProfileData({
        name: user.name || '',
        organization_name: user.organization_name || '',
        cause_description: user.cause_description || '',
        phone: user.phone || ''
      });
    }
  }, [user]);

  const fetchData = async () => {
    try {
      const [statsRes, earningsRes, referralStatsRes, referralsRes] = await Promise.all([
        axios.get(`${API_URL}/api/stats/fundraiser/${user.user_id}`, { withCredentials: true }),
        axios.get(`${API_URL}/api/earnings/${user.user_id}`, { withCredentials: true }),
        axios.get(`${API_URL}/api/referral-stats/${user.user_id}`, { withCredentials: true }),
        axios.get(`${API_URL}/api/referrals/${user.user_id}`, { withCredentials: true })
      ]);
      setStats(statsRes.data);
      setEarnings(earningsRes.data);
      setReferralStats(referralStatsRes.data);
      setReferrals(referralsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileSuccess('');
    try {
      await axios.put(`${API_URL}/api/fundraisers/${user.user_id}`, profileData, { withCredentials: true });
      await refreshUser();
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setProfileLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background-base flex items-center justify-center">
        <Leaf className="w-12 h-12 text-brand-primary animate-pulse" weight="duotone" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-base flex">
      {/* Sidebar */}
      <aside className="w-64 bg-brand-primary fixed h-full">
        <div className="p-6">
          <Link to="/" className="flex items-center gap-2 mb-10">
            <Leaf className="w-8 h-8 text-text-inverse" weight="duotone" />
            <span className="font-heading font-bold text-lg text-text-inverse">Livegood</span>
          </Link>

          <nav className="space-y-2">
            {[
              { id: 'overview', label: 'Overview', icon: House },
              { id: 'earnings', label: 'Earnings', icon: ChartLine },
              { id: 'referrals', label: 'Referrals', icon: Users },
              { id: 'profile', label: 'Profile', icon: Gear }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-left transition-colors ${
                  activeTab === item.id 
                    ? 'bg-white/20 text-white' 
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
                data-testid={`nav-${item.id}`}
              >
                <item.icon weight={activeTab === item.id ? 'fill' : 'regular'} className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{user?.name}</p>
              <p className="text-white/60 text-sm truncate">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full border-white/30 text-white hover:bg-white/10"
            data-testid="logout-btn"
          >
            <SignOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-[1200px] mx-auto">
          {/* Header */}
          <motion.div 
            className="mb-8"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-text-main tracking-tight">
              {activeTab === 'overview' && 'Dashboard Overview'}
              {activeTab === 'earnings' && 'Earnings History'}
              {activeTab === 'referrals' && 'Referral Program'}
              {activeTab === 'profile' && 'Profile Settings'}
            </h1>
            <p className="text-text-muted mt-1">
              {activeTab === 'overview' && 'Track your fundraising progress'}
              {activeTab === 'earnings' && 'View your commission history'}
              {activeTab === 'referrals' && 'Invite others and earn $10 per approved referral'}
              {activeTab === 'profile' && 'Manage your account details'}
            </p>
          </motion.div>

          {/* Approval Status Banner */}
          {!user?.is_approved && (
            <motion.div 
              className="bg-status-warning/10 border border-status-warning/20 rounded-lg p-4 mb-6 flex items-start gap-3"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Clock className="w-5 h-5 text-status-warning flex-shrink-0 mt-0.5" weight="fill" />
              <div>
                <p className="font-medium text-text-main">Pending Approval</p>
                <p className="text-text-muted text-sm">Your account is awaiting admin approval. You'll receive an email once approved.</p>
              </div>
            </motion.div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {/* Stats Cards */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Total Earnings</CardTitle>
                    <CurrencyDollar className="w-5 h-5 text-brand-accent" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="total-earnings">
                      {formatCurrency(stats?.total_earnings)}
                    </div>
                    <p className="text-xs text-text-muted mt-1">Lifetime commissions</p>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Recent Earnings</CardTitle>
                    <ChartLineUp className="w-5 h-5 text-status-success" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="recent-earnings">
                      {formatCurrency(stats?.recent_earnings)}
                    </div>
                    <p className="text-xs text-text-muted mt-1">Last 30 days</p>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Account Status</CardTitle>
                    {user?.is_approved 
                      ? <CheckCircle className="w-5 h-5 text-status-success" weight="fill" />
                      : <Clock className="w-5 h-5 text-status-warning" weight="fill" />
                    }
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="account-status">
                      {user?.is_approved ? 'Approved' : 'Pending'}
                    </div>
                    <p className="text-xs text-text-muted mt-1">{stats?.earnings_count || 0} total transactions</p>
                  </CardContent>
                </Card>
              </div>

              {/* Organization Info */}
              <Card className="bg-background-surface border-borders-subtle mb-8">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Buildings weight="duotone" className="w-5 h-5 text-brand-primary" />
                    Your Cause
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-text-muted mb-1">Organization</p>
                      <p className="font-medium text-text-main">{user?.organization_name || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-text-muted mb-1">Contact</p>
                      <p className="font-medium text-text-main">{user?.phone || 'Not specified'}</p>
                    </div>
                    <div className="md:col-span-2">
                      <p className="text-sm text-text-muted mb-1">Cause Description</p>
                      <p className="text-text-main">{user?.cause_description || 'Not specified'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Recent Earnings */}
              <Card className="bg-background-surface border-borders-subtle">
                <CardHeader>
                  <CardTitle>Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                  {earnings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Source</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earnings.slice(0, 5).map((earning) => (
                          <TableRow key={earning.earning_id}>
                            <TableCell>{formatDate(earning.created_at)}</TableCell>
                            <TableCell>{earning.description}</TableCell>
                            <TableCell className="capitalize">{earning.source}</TableCell>
                            <TableCell className="text-right font-medium text-status-success">
                              +{formatCurrency(earning.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-text-muted">
                      <CurrencyDollar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No earnings yet. Start sharing to earn commissions!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Earnings Tab */}
          {activeTab === 'earnings' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="bg-background-surface border-borders-subtle">
                <CardHeader>
                  <CardTitle>All Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                  {earnings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Source</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earnings.map((earning) => (
                          <TableRow key={earning.earning_id}>
                            <TableCell>{formatDate(earning.created_at)}</TableCell>
                            <TableCell>{earning.description}</TableCell>
                            <TableCell className="capitalize">{earning.source}</TableCell>
                            <TableCell className="text-right font-medium text-status-success">
                              +{formatCurrency(earning.amount)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-text-muted">
                      <ChartLine className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-text-main mb-1">No earnings recorded</p>
                      <p className="text-sm">Your commissions will appear here once you start earning.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Referrals Tab */}
          {activeTab === 'referrals' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              {/* Referral Code Card */}
              <Card className="bg-background-surface border-borders-subtle mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Share weight="duotone" className="w-5 h-5 text-brand-accent" />
                    Your Referral Code
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 mb-4">
                    <div className="flex-1 bg-background-surface-alt border border-borders-subtle rounded-md px-4 py-3 font-mono text-lg font-bold tracking-wider" data-testid="referral-code">
                      {referralStats?.referral_code || user?.referral_code || 'Loading...'}
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(referralStats?.referral_code || user?.referral_code || '');
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="border-borders-subtle"
                      data-testid="copy-referral-code"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      {copiedCode ? 'Copied!' : 'Copy'}
                    </Button>
                  </div>
                  <p className="text-text-muted text-sm mb-4">
                    Share this code with other organizations. When they register and get approved, you'll earn <span className="font-bold text-brand-accent">$10</span> per referral!
                  </p>
                  <div className="bg-background-surface-alt rounded-md p-4">
                    <p className="text-sm text-text-muted mb-2">Share this link:</p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-background-surface border border-borders-subtle rounded px-3 py-2 text-sm break-all">
                        {typeof window !== 'undefined' ? `${window.location.origin}/register?ref=${referralStats?.referral_code || user?.referral_code || ''}` : ''}
                      </code>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const url = `${window.location.origin}/register?ref=${referralStats?.referral_code || user?.referral_code || ''}`;
                          navigator.clipboard.writeText(url);
                          setCopiedCode(true);
                          setTimeout(() => setCopiedCode(false), 2000);
                        }}
                        className="border-borders-subtle"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Referral Stats */}
              <div className="grid md:grid-cols-3 gap-6 mb-6">
                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Total Referrals</CardTitle>
                    <Users className="w-5 h-5 text-brand-primary" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="total-referrals">
                      {referralStats?.total_referrals || 0}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Active Referrals</CardTitle>
                    <CheckCircle className="w-5 h-5 text-status-success" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="active-referrals">
                      {referralStats?.active_referrals || 0}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Referral Earnings</CardTitle>
                    <CurrencyDollar className="w-5 h-5 text-brand-accent" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-2xl font-bold text-text-main" data-testid="referral-earnings">
                      {formatCurrency(referralStats?.referral_earnings)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Referrals List */}
              <Card className="bg-background-surface border-borders-subtle">
                <CardHeader>
                  <CardTitle>Your Referrals</CardTitle>
                </CardHeader>
                <CardContent>
                  {referrals.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Organization</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {referrals.map((referral) => (
                          <TableRow key={referral.referral_id}>
                            <TableCell>{formatDate(referral.created_at)}</TableCell>
                            <TableCell className="font-medium">{referral.referred_user?.name || 'Unknown'}</TableCell>
                            <TableCell>{referral.referred_user?.organization_name || '-'}</TableCell>
                            <TableCell>
                              {referral.status === 'active' ? (
                                <span className="inline-flex items-center gap-1 text-status-success text-sm">
                                  <CheckCircle weight="fill" className="w-4 h-4" />
                                  Active (+$10)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-status-warning text-sm">
                                  <Clock weight="fill" className="w-4 h-4" />
                                  Pending Approval
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-text-muted">
                      <Users className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-text-main mb-1">No referrals yet</p>
                      <p className="text-sm">Share your referral code to start earning!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Profile Tab */}
          {activeTab === 'profile' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="bg-background-surface border-borders-subtle max-w-2xl">
                <CardHeader>
                  <CardTitle>Edit Profile</CardTitle>
                </CardHeader>
                <CardContent>
                  {profileSuccess && (
                    <div className="bg-status-success/10 border border-status-success/20 text-status-success px-4 py-3 rounded-md mb-6 flex items-center gap-2">
                      <CheckCircle weight="fill" className="w-5 h-5" />
                      {profileSuccess}
                    </div>
                  )}

                  <form onSubmit={handleProfileUpdate} className="space-y-6">
                    <div>
                      <Label htmlFor="name">Your Name</Label>
                      <Input
                        id="name"
                        value={profileData.name}
                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                        className="mt-1.5 bg-background-surface-alt border-borders-subtle"
                        data-testid="profile-name-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="organization_name">Organization Name</Label>
                      <Input
                        id="organization_name"
                        value={profileData.organization_name}
                        onChange={(e) => setProfileData({ ...profileData, organization_name: e.target.value })}
                        className="mt-1.5 bg-background-surface-alt border-borders-subtle"
                        data-testid="profile-org-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        value={profileData.phone}
                        onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                        className="mt-1.5 bg-background-surface-alt border-borders-subtle"
                        data-testid="profile-phone-input"
                      />
                    </div>

                    <div>
                      <Label htmlFor="cause_description">Cause Description</Label>
                      <Textarea
                        id="cause_description"
                        value={profileData.cause_description}
                        onChange={(e) => setProfileData({ ...profileData, cause_description: e.target.value })}
                        className="mt-1.5 bg-background-surface-alt border-borders-subtle min-h-[120px]"
                        data-testid="profile-cause-input"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={profileLoading}
                      className="bg-brand-accent hover:bg-brand-accent-hover text-white"
                      data-testid="profile-save-btn"
                    >
                      {profileLoading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
