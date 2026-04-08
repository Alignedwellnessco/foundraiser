import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Leaf, Heart, Users, ChartLineUp, ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { Button } from '../components/ui/button';

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 }
};

const stagger = {
  animate: {
    transition: {
      staggerChildren: 0.1
    }
  }
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background-base">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background-base/90 backdrop-blur-md border-b border-borders-subtle">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Leaf className="w-8 h-8 text-brand-primary" weight="duotone" />
            <span className="font-heading font-bold text-xl text-brand-primary">Livegood Fundraisers</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <a href="#how-it-works" className="text-text-muted hover:text-text-main transition-colors">How It Works</a>
            <a href="#benefits" className="text-text-muted hover:text-text-main transition-colors">Benefits</a>
            <a href="#about" className="text-text-muted hover:text-text-main transition-colors">About</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link to="/login">
              <Button variant="ghost" className="text-brand-primary hover:bg-brand-primary/10" data-testid="header-login-btn">
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button className="bg-brand-accent hover:bg-brand-accent-hover text-white" data-testid="header-register-btn">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-[85vh] flex items-center">
        <div 
          className="absolute inset-0 bg-cover bg-center"
          style={{ 
            backgroundImage: `url('https://images.unsplash.com/photo-1758599668429-121d54188b9c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwzfHxkaXZlcnNlJTIwY29tbXVuaXR5JTIwdm9sdW50ZWVyJTIwZ3JvdXB8ZW58MHx8fHwxNzc1NjEzNDU1fDA&ixlib=rb-4.1.0&q=85')`
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-transparent" />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-6 md:px-12 py-24">
          <motion.div 
            className="max-w-2xl"
            initial="initial"
            animate="animate"
            variants={stagger}
          >
            <motion.span 
              variants={fadeUp}
              className="inline-block px-4 py-2 bg-brand-accent/20 text-brand-accent rounded-full text-sm font-medium mb-6"
            >
              Free Enrollment for All Causes
            </motion.span>
            <motion.h1 
              variants={fadeUp}
              className="font-heading text-4xl md:text-5xl lg:text-6xl font-bold text-white tracking-tighter mb-6"
            >
              Fundraise for Your Cause with Livegood
            </motion.h1>
            <motion.p 
              variants={fadeUp}
              className="text-lg md:text-xl text-white/80 mb-8 leading-relaxed"
            >
              Join our community of fundraisers supporting health and wellness. Enroll for free and start generating funds for your organization through Livegood's premium health supplements.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4">
              <Link to="/register">
                <Button 
                  size="lg" 
                  className="bg-brand-accent hover:bg-brand-accent-hover text-white px-8 py-6 text-lg"
                  data-testid="hero-cta-btn"
                >
                  Start Fundraising <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <a href="#how-it-works">
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-white text-white hover:bg-white hover:text-brand-primary px-8 py-6 text-lg"
                >
                  Learn More
                </Button>
              </a>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-background-surface border-y border-borders-subtle">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '500+', label: 'Active Fundraisers' },
              { value: '$2M+', label: 'Funds Raised' },
              { value: '100+', label: 'Causes Supported' },
              { value: '98%', label: 'Satisfaction Rate' }
            ].map((stat, i) => (
              <motion.div 
                key={i}
                className="text-center"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <div className="font-heading text-3xl md:text-4xl font-bold text-brand-primary">{stat.value}</div>
                <div className="text-text-muted mt-1">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <motion.div 
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-xs tracking-[0.2em] uppercase text-brand-accent font-medium">Simple Process</span>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-main tracking-tight mt-3">
              How Fundraising Works
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Users weight="duotone" className="w-12 h-12 text-brand-accent" />,
                title: 'Register Free',
                description: 'Sign up your organization at no cost. Tell us about your cause and how you plan to make a difference.'
              },
              {
                icon: <Heart weight="duotone" className="w-12 h-12 text-brand-accent" />,
                title: 'Share & Support',
                description: 'Share Livegood health supplements with your network. Each purchase contributes to your fundraising goal.'
              },
              {
                icon: <ChartLineUp weight="duotone" className="w-12 h-12 text-brand-accent" />,
                title: 'Earn Commissions',
                description: 'Track your earnings in real-time. Withdraw funds directly to support your cause whenever you want.'
              }
            ].map((step, i) => (
              <motion.div
                key={i}
                className="bg-background-surface border border-borders-subtle rounded-lg p-8 card-hover"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <div className="mb-4">{step.icon}</div>
                <h3 className="font-heading text-xl font-bold text-text-main mb-3">{step.title}</h3>
                <p className="text-text-muted leading-relaxed">{step.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Bento Grid */}
      <section id="benefits" className="py-24 md:py-32 bg-brand-primary">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <motion.div 
            className="mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <span className="text-xs tracking-[0.2em] uppercase text-brand-secondary font-medium">Why Join Us</span>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-inverse tracking-tight mt-3">
              Benefits for Your Cause
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Large card */}
            <motion.div 
              className="md:col-span-2 md:row-span-2 relative rounded-lg overflow-hidden"
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
            >
              <img 
                src="https://images.pexels.com/photos/4971796/pexels-photo-4971796.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                alt="Wellness community"
                className="w-full h-full object-cover min-h-[400px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-8">
                <div>
                  <h3 className="font-heading text-2xl font-bold text-white mb-2">Support Health & Wellness</h3>
                  <p className="text-white/80">Partner with a brand that promotes healthy living while raising funds for your cause.</p>
                </div>
              </div>
            </motion.div>

            {/* Small cards */}
            <motion.div 
              className="bg-background-surface rounded-lg p-6 border border-borders-subtle"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <CheckCircle weight="duotone" className="w-10 h-10 text-brand-accent mb-4" />
              <h3 className="font-heading text-lg font-bold text-text-main mb-2">Zero Enrollment Fees</h3>
              <p className="text-text-muted text-sm">Start fundraising without any upfront costs. 100% free to join.</p>
            </motion.div>

            <motion.div 
              className="bg-background-surface rounded-lg p-6 border border-borders-subtle"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
              viewport={{ once: true }}
            >
              <CheckCircle weight="duotone" className="w-10 h-10 text-brand-accent mb-4" />
              <h3 className="font-heading text-lg font-bold text-text-main mb-2">Real-Time Tracking</h3>
              <p className="text-text-muted text-sm">Monitor your earnings and impact with our intuitive dashboard.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Products Section */}
      <section className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="text-xs tracking-[0.2em] uppercase text-brand-accent font-medium">Quality Products</span>
              <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-main tracking-tight mt-3 mb-6">
                Premium Health Supplements
              </h2>
              <p className="text-text-muted mb-6 leading-relaxed">
                Livegood offers a range of high-quality health supplements that your supporters will love. From vitamins to wellness products, every purchase helps your cause while promoting healthier lives.
              </p>
              <ul className="space-y-3 mb-8">
                {['Organic & Natural Ingredients', 'Third-Party Tested', 'Competitive Pricing', 'Customer Satisfaction Guaranteed'].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle weight="fill" className="w-5 h-5 text-status-success" />
                    <span className="text-text-main">{item}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register">
                <Button className="bg-brand-accent hover:bg-brand-accent-hover text-white" data-testid="products-cta-btn">
                  Join as Fundraiser
                </Button>
              </Link>
            </motion.div>
            <motion.div
              className="relative"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <img 
                src="https://images.pexels.com/photos/7615571/pexels-photo-7615571.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
                alt="Health supplements"
                className="rounded-lg shadow-lg"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="about" className="py-24 md:py-32 bg-background-surface-alt">
        <div className="max-w-4xl mx-auto px-6 md:px-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <img 
              src="https://images.unsplash.com/photo-1758599668209-783bd3691ec8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwyfHxkaXZlcnNlJTIwY29tbXVuaXR5JTIwdm9sdW50ZWVyJTIwZ3JvdXB8ZW58MHx8fHwxNzc1NjEzNDU1fDA&ixlib=rb-4.1.0&q=85"
              alt="Community volunteer"
              className="w-32 h-32 rounded-full object-cover mx-auto mb-8 border-4 border-brand-secondary"
            />
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-text-main tracking-tight mb-6">
              Ready to Make a Difference?
            </h2>
            <p className="text-text-muted text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
              Join hundreds of organizations using Livegood to fund their missions. From schools to charities, sports teams to community groups - every cause is welcome.
            </p>
            <Link to="/register">
              <Button 
                size="lg" 
                className="bg-brand-accent hover:bg-brand-accent-hover text-white px-10 py-6 text-lg"
                data-testid="final-cta-btn"
              >
                Register Your Organization <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-brand-primary py-12">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <Leaf className="w-6 h-6 text-text-inverse" weight="duotone" />
              <span className="font-heading font-bold text-lg text-text-inverse">Livegood Fundraisers</span>
            </div>
            <div className="flex gap-8 text-text-inverse/70">
              <a href="#how-it-works" className="hover:text-text-inverse transition-colors">How It Works</a>
              <a href="#benefits" className="hover:text-text-inverse transition-colors">Benefits</a>
              <Link to="/login" className="hover:text-text-inverse transition-colors">Login</Link>
            </div>
            <p className="text-text-inverse/50 text-sm">
              © 2026 Livegood Fundraisers. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
