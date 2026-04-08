import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Leaf, SignOut, House, Users, ChartLine, CurrencyDollar,
  User, CheckCircle, XCircle, Clock, MagnifyingGlass,
  Plus, Trash, Eye, PencilSimple
} from '@phosphor-icons/react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [fundraisers, setFundraisers] = useState([]);
  const [earnings, setEarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal states
  const [selectedFundraiser, setSelectedFundraiser] = useState(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [earningModalOpen, setEarningModalOpen] = useState(false);
  const [newEarning, setNewEarning] = useState({ fundraiser_id: '', amount: '', description: '', source: 'commission' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, fundraisersRes, earningsRes] = await Promise.all([
        axios.get(`${API_URL}/api/stats/admin`, { withCredentials: true }),
        axios.get(`${API_URL}/api/fundraisers`, { withCredentials: true }),
        axios.get(`${API_URL}/api/earnings`, { withCredentials: true })
      ]);
      setStats(statsRes.data);
      setFundraisers(fundraisersRes.data);
      setEarnings(earningsRes.data);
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

  const handleApproval = async (userId, approve) => {
    try {
      await axios.put(`${API_URL}/api/fundraisers/${userId}`, { is_approved: approve }, { withCredentials: true });
      fetchData();
    } catch (error) {
      console.error('Error updating approval:', error);
    }
  };

  const handleDelete = async () => {
    if (!selectedFundraiser) return;
    try {
      await axios.delete(`${API_URL}/api/fundraisers/${selectedFundraiser.user_id}`, { withCredentials: true });
      setDeleteModalOpen(false);
      setSelectedFundraiser(null);
      fetchData();
    } catch (error) {
      console.error('Error deleting fundraiser:', error);
    }
  };

  const handleAddEarning = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/api/earnings`, {
        ...newEarning,
        amount: parseFloat(newEarning.amount)
      }, { withCredentials: true });
      setEarningModalOpen(false);
      setNewEarning({ fundraiser_id: '', amount: '', description: '', source: 'commission' });
      fetchData();
    } catch (error) {
      console.error('Error adding earning:', error);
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

  const filteredFundraisers = fundraisers.filter(f => 
    f.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.organization_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
            <span className="font-heading font-bold text-lg text-text-inverse">Livegood Admin</span>
          </Link>

          <nav className="space-y-2">
            {[
              { id: 'overview', label: 'Overview', icon: House },
              { id: 'fundraisers', label: 'Fundraisers', icon: Users },
              { id: 'earnings', label: 'All Earnings', icon: ChartLine }
            ].map(item => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-md text-left transition-colors ${
                  activeTab === item.id 
                    ? 'bg-white/20 text-white' 
                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`}
                data-testid={`admin-nav-${item.id}`}
              >
                <item.icon weight={activeTab === item.id ? 'fill' : 'regular'} className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-brand-accent flex items-center justify-center">
              <User className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{user?.name}</p>
              <p className="text-white/60 text-sm">Administrator</p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full border-white/30 text-white hover:bg-white/10"
            data-testid="admin-logout-btn"
          >
            <SignOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <div className="max-w-[1400px] mx-auto">
          {/* Header */}
          <motion.div 
            className="mb-8 flex items-center justify-between"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div>
              <h1 className="font-heading text-3xl font-bold text-text-main tracking-tight">
                {activeTab === 'overview' && 'Admin Dashboard'}
                {activeTab === 'fundraisers' && 'Manage Fundraisers'}
                {activeTab === 'earnings' && 'Earnings Management'}
              </h1>
              <p className="text-text-muted mt-1">
                {activeTab === 'overview' && 'Overview of platform performance'}
                {activeTab === 'fundraisers' && 'Approve and manage fundraiser accounts'}
                {activeTab === 'earnings' && 'Track and record commissions'}
              </p>
            </div>

            {activeTab === 'earnings' && (
              <Button 
                onClick={() => setEarningModalOpen(true)}
                className="bg-brand-accent hover:bg-brand-accent-hover text-white"
                data-testid="add-earning-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Earning
              </Button>
            )}
          </motion.div>

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {/* Stats Cards */}
              <div className="grid md:grid-cols-4 gap-6 mb-8">
                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Total Fundraisers</CardTitle>
                    <Users className="w-5 h-5 text-brand-primary" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-3xl font-bold text-text-main" data-testid="admin-total-fundraisers">
                      {stats?.total_fundraisers || 0}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Pending Approvals</CardTitle>
                    <Clock className="w-5 h-5 text-status-warning" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-3xl font-bold text-text-main" data-testid="admin-pending-approvals">
                      {stats?.pending_approvals || 0}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Approved</CardTitle>
                    <CheckCircle className="w-5 h-5 text-status-success" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-3xl font-bold text-text-main" data-testid="admin-approved">
                      {stats?.approved_fundraisers || 0}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-background-surface border-borders-subtle">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-text-muted">Total Earnings</CardTitle>
                    <CurrencyDollar className="w-5 h-5 text-brand-accent" weight="duotone" />
                  </CardHeader>
                  <CardContent>
                    <div className="font-heading text-3xl font-bold text-text-main" data-testid="admin-total-earnings">
                      {formatCurrency(stats?.total_earnings)}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Pending Approvals */}
              <Card className="bg-background-surface border-borders-subtle mb-8">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock weight="duotone" className="w-5 h-5 text-status-warning" />
                    Pending Approvals
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {fundraisers.filter(f => !f.is_approved).length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Organization</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Registered</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fundraisers.filter(f => !f.is_approved).slice(0, 5).map((fundraiser) => (
                          <TableRow key={fundraiser.user_id}>
                            <TableCell className="font-medium">{fundraiser.name}</TableCell>
                            <TableCell>{fundraiser.organization_name || '-'}</TableCell>
                            <TableCell>{fundraiser.email}</TableCell>
                            <TableCell>{formatDate(fundraiser.created_at)}</TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  onClick={() => handleApproval(fundraiser.user_id, true)}
                                  className="bg-status-success hover:bg-status-success/80 text-white"
                                  data-testid={`approve-${fundraiser.user_id}`}
                                >
                                  <CheckCircle weight="bold" className="w-4 h-4" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setSelectedFundraiser(fundraiser);
                                    setViewModalOpen(true);
                                  }}
                                  className="border-borders-subtle"
                                  data-testid={`view-${fundraiser.user_id}`}
                                >
                                  <Eye weight="bold" className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-text-muted">
                      <CheckCircle className="w-12 h-12 mx-auto mb-3 text-status-success/50" />
                      <p>No pending approvals</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Recent Earnings */}
              <Card className="bg-background-surface border-borders-subtle">
                <CardHeader>
                  <CardTitle>Recent Earnings</CardTitle>
                </CardHeader>
                <CardContent>
                  {earnings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Fundraiser</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earnings.slice(0, 5).map((earning) => {
                          const fundraiser = fundraisers.find(f => f.user_id === earning.fundraiser_id);
                          return (
                            <TableRow key={earning.earning_id}>
                              <TableCell>{formatDate(earning.created_at)}</TableCell>
                              <TableCell>{fundraiser?.name || 'Unknown'}</TableCell>
                              <TableCell>{earning.description}</TableCell>
                              <TableCell className="text-right font-medium text-status-success">
                                +{formatCurrency(earning.amount)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-text-muted">
                      <CurrencyDollar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No earnings recorded yet</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Fundraisers Tab */}
          {activeTab === 'fundraisers' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {/* Search */}
              <div className="mb-6">
                <div className="relative max-w-md">
                  <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <Input
                    placeholder="Search by name, email, or organization..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-background-surface border-borders-subtle"
                    data-testid="search-fundraisers"
                  />
                </div>
              </div>

              <Card className="bg-background-surface border-borders-subtle">
                <CardContent className="pt-6">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Organization</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Earnings</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredFundraisers.map((fundraiser) => (
                        <TableRow key={fundraiser.user_id}>
                          <TableCell className="font-medium">{fundraiser.name}</TableCell>
                          <TableCell>{fundraiser.organization_name || '-'}</TableCell>
                          <TableCell>{fundraiser.email}</TableCell>
                          <TableCell>
                            {fundraiser.is_approved ? (
                              <Badge className="bg-status-success/10 text-status-success border-status-success/20">
                                <CheckCircle weight="fill" className="w-3 h-3 mr-1" />
                                Approved
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="border-status-warning text-status-warning">
                                <Clock weight="fill" className="w-3 h-3 mr-1" />
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">{formatCurrency(fundraiser.total_earnings)}</TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" data-testid={`actions-${fundraiser.user_id}`}>
                                  <PencilSimple className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => {
                                  setSelectedFundraiser(fundraiser);
                                  setViewModalOpen(true);
                                }}>
                                  <Eye className="w-4 h-4 mr-2" />
                                  View Details
                                </DropdownMenuItem>
                                {!fundraiser.is_approved && (
                                  <DropdownMenuItem onClick={() => handleApproval(fundraiser.user_id, true)}>
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                    Approve
                                  </DropdownMenuItem>
                                )}
                                {fundraiser.is_approved && (
                                  <DropdownMenuItem onClick={() => handleApproval(fundraiser.user_id, false)}>
                                    <XCircle className="w-4 h-4 mr-2" />
                                    Revoke Approval
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem 
                                  onClick={() => {
                                    setSelectedFundraiser(fundraiser);
                                    setDeleteModalOpen(true);
                                  }}
                                  className="text-status-error focus:text-status-error"
                                >
                                  <Trash className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {filteredFundraisers.length === 0 && (
                    <div className="text-center py-12 text-text-muted">
                      <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No fundraisers found</p>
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
            >
              <Card className="bg-background-surface border-borders-subtle">
                <CardContent className="pt-6">
                  {earnings.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Fundraiser</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Source</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {earnings.map((earning) => {
                          const fundraiser = fundraisers.find(f => f.user_id === earning.fundraiser_id);
                          return (
                            <TableRow key={earning.earning_id}>
                              <TableCell>{formatDate(earning.created_at)}</TableCell>
                              <TableCell className="font-medium">{fundraiser?.name || 'Unknown'}</TableCell>
                              <TableCell>{earning.description}</TableCell>
                              <TableCell className="capitalize">{earning.source}</TableCell>
                              <TableCell className="text-right font-medium text-status-success">
                                +{formatCurrency(earning.amount)}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-text-muted">
                      <ChartLine className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="font-medium text-text-main mb-1">No earnings recorded</p>
                      <p className="text-sm">Click "Add Earning" to record a new commission.</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </main>

      {/* View Fundraiser Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="bg-background-surface">
          <DialogHeader>
            <DialogTitle>Fundraiser Details</DialogTitle>
          </DialogHeader>
          {selectedFundraiser && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-text-muted">Name</p>
                  <p className="font-medium">{selectedFundraiser.name}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted">Email</p>
                  <p className="font-medium">{selectedFundraiser.email}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted">Phone</p>
                  <p className="font-medium">{selectedFundraiser.phone || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted">Organization</p>
                  <p className="font-medium">{selectedFundraiser.organization_name || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted">Status</p>
                  <p className="font-medium">{selectedFundraiser.is_approved ? 'Approved' : 'Pending'}</p>
                </div>
                <div>
                  <p className="text-sm text-text-muted">Total Earnings</p>
                  <p className="font-medium">{formatCurrency(selectedFundraiser.total_earnings)}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-text-muted">Cause Description</p>
                <p className="mt-1">{selectedFundraiser.cause_description || 'No description provided'}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">Registered</p>
                <p className="font-medium">{formatDate(selectedFundraiser.created_at)}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewModalOpen(false)}>Close</Button>
            {selectedFundraiser && !selectedFundraiser.is_approved && (
              <Button 
                onClick={() => {
                  handleApproval(selectedFundraiser.user_id, true);
                  setViewModalOpen(false);
                }}
                className="bg-status-success hover:bg-status-success/80 text-white"
              >
                Approve Fundraiser
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="bg-background-surface">
          <DialogHeader>
            <DialogTitle>Delete Fundraiser</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedFundraiser?.name}? This action cannot be undone and will also delete all their earnings records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
            <Button 
              onClick={handleDelete}
              className="bg-status-error hover:bg-status-error/80 text-white"
              data-testid="confirm-delete-btn"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Earning Modal */}
      <Dialog open={earningModalOpen} onOpenChange={setEarningModalOpen}>
        <DialogContent className="bg-background-surface">
          <DialogHeader>
            <DialogTitle>Add New Earning</DialogTitle>
            <DialogDescription>
              Record a new commission for a fundraiser.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddEarning} className="space-y-4">
            <div>
              <Label htmlFor="fundraiser_id">Fundraiser</Label>
              <select
                id="fundraiser_id"
                value={newEarning.fundraiser_id}
                onChange={(e) => setNewEarning({ ...newEarning, fundraiser_id: e.target.value })}
                className="w-full mt-1.5 px-3 py-2 bg-background-surface-alt border border-borders-subtle rounded-md"
                required
                data-testid="earning-fundraiser-select"
              >
                <option value="">Select a fundraiser</option>
                {fundraisers.filter(f => f.is_approved).map(f => (
                  <option key={f.user_id} value={f.user_id}>{f.name} - {f.organization_name}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="amount">Amount ($)</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                min="0"
                value={newEarning.amount}
                onChange={(e) => setNewEarning({ ...newEarning, amount: e.target.value })}
                className="mt-1.5 bg-background-surface-alt border-borders-subtle"
                required
                data-testid="earning-amount-input"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={newEarning.description}
                onChange={(e) => setNewEarning({ ...newEarning, description: e.target.value })}
                className="mt-1.5 bg-background-surface-alt border-borders-subtle"
                placeholder="e.g., Product sale commission"
                required
                data-testid="earning-description-input"
              />
            </div>
            <div>
              <Label htmlFor="source">Source</Label>
              <select
                id="source"
                value={newEarning.source}
                onChange={(e) => setNewEarning({ ...newEarning, source: e.target.value })}
                className="w-full mt-1.5 px-3 py-2 bg-background-surface-alt border border-borders-subtle rounded-md"
                data-testid="earning-source-select"
              >
                <option value="commission">Commission</option>
                <option value="bonus">Bonus</option>
                <option value="referral">Referral</option>
              </select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEarningModalOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-brand-accent hover:bg-brand-accent-hover text-white" data-testid="save-earning-btn">
                Add Earning
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
