#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime

class LivegoodAPITester:
    def __init__(self, base_url="https://mission-marketplace.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.admin_token = None
        self.fundraiser_token = None
        self.fundraiser_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, cookies=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        
        # Default headers
        default_headers = {'Content-Type': 'application/json'}
        if headers:
            default_headers.update(headers)
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=default_headers, cookies=cookies)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=default_headers, cookies=cookies)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=default_headers, cookies=cookies)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=default_headers, cookies=cookies)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                error_detail = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_data = response.json()
                    if 'detail' in error_data:
                        error_detail += f" - {error_data['detail']}"
                except:
                    pass
                self.log_test(name, False, error_detail)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@livegoodfundraisers.com", "password": "Admin123!"}
        )
        
        if success and response.get('role') == 'admin':
            # Store cookies for future requests
            return True
        return False

    def test_fundraiser_registration(self):
        """Test fundraiser registration"""
        timestamp = datetime.now().strftime("%H%M%S")
        test_data = {
            "name": f"Test Fundraiser {timestamp}",
            "email": f"test{timestamp}@example.com",
            "password": "TestPass123!",
            "organization_name": f"Test Org {timestamp}",
            "cause_description": "Testing fundraiser registration",
            "phone": "+1234567890"
        }
        
        success, response = self.run_test(
            "Fundraiser Registration",
            "POST",
            "auth/register",
            200,
            data=test_data
        )
        
        if success and response.get('user_id'):
            self.fundraiser_id = response['user_id']
            return True
        return False

    def test_fundraiser_login(self):
        """Test fundraiser login"""
        timestamp = datetime.now().strftime("%H%M%S")
        success, response = self.run_test(
            "Fundraiser Login",
            "POST",
            "auth/login",
            200,
            data={"email": f"test{timestamp}@example.com", "password": "TestPass123!"}
        )
        return success

    def test_get_admin_stats(self):
        """Test admin stats endpoint"""
        return self.run_test("Get Admin Stats", "GET", "stats/admin", 200)

    def test_get_fundraisers(self):
        """Test get all fundraisers (admin only)"""
        return self.run_test("Get All Fundraisers", "GET", "fundraisers", 200)

    def test_get_pending_fundraisers(self):
        """Test get pending fundraisers"""
        return self.run_test("Get Pending Fundraisers", "GET", "fundraisers/pending", 200)

    def test_approve_fundraiser(self):
        """Test fundraiser approval"""
        if not self.fundraiser_id:
            self.log_test("Approve Fundraiser", False, "No fundraiser ID available")
            return False
            
        return self.run_test(
            "Approve Fundraiser",
            "PUT",
            f"fundraisers/{self.fundraiser_id}",
            200,
            data={"is_approved": True}
        )

    def test_add_earning(self):
        """Test adding earning for fundraiser (requires admin login)"""
        if not self.fundraiser_id:
            self.log_test("Add Earning", False, "No fundraiser ID available")
            return False
        
        # Re-login as admin for this operation
        admin_login_success, _ = self.run_test(
            "Admin Re-login for Earnings",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@livegoodfundraisers.com", "password": "Admin123!"}
        )
        
        if not admin_login_success:
            self.log_test("Add Earning", False, "Failed to re-login as admin")
            return False
            
        return self.run_test(
            "Add Earning",
            "POST",
            "earnings",
            200,
            data={
                "fundraiser_id": self.fundraiser_id,
                "amount": 50.00,
                "description": "Test commission",
                "source": "commission"
            }
        )

    def test_get_earnings(self):
        """Test get all earnings"""
        return self.run_test("Get All Earnings", "GET", "earnings", 200)

    def test_get_fundraiser_earnings(self):
        """Test get fundraiser specific earnings"""
        if not self.fundraiser_id:
            self.log_test("Get Fundraiser Earnings", False, "No fundraiser ID available")
            return False
            
        return self.run_test("Get Fundraiser Earnings", "GET", f"earnings/{self.fundraiser_id}", 200)

    def test_get_fundraiser_stats(self):
        """Test get fundraiser stats"""
        if not self.fundraiser_id:
            self.log_test("Get Fundraiser Stats", False, "No fundraiser ID available")
            return False
            
        return self.run_test("Get Fundraiser Stats", "GET", f"stats/fundraiser/{self.fundraiser_id}", 200)

    def test_auth_me(self):
        """Test get current user endpoint"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_logout(self):
        """Test logout"""
        return self.run_test("Logout", "POST", "auth/logout", 200)

    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("🚀 Starting Livegood Fundraiser API Tests")
        print("=" * 50)
        
        # Test basic connectivity
        self.test_root_endpoint()
        
        # Test admin authentication and functionality
        print("\n📋 Testing Admin Authentication...")
        if self.test_admin_login():
            print("\n📊 Testing Admin Endpoints...")
            self.test_get_admin_stats()
            self.test_get_fundraisers()
            self.test_get_pending_fundraisers()
            self.test_get_earnings()
        
        # Test fundraiser registration and functionality
        print("\n👤 Testing Fundraiser Registration...")
        if self.test_fundraiser_registration():
            print("\n🔐 Testing Fundraiser Login...")
            self.test_fundraiser_login()
            
            # Test admin actions on fundraiser
            print("\n⚙️ Testing Admin Actions...")
            self.test_approve_fundraiser()
            self.test_add_earning()
            self.test_get_fundraiser_earnings()
            self.test_get_fundraiser_stats()
        
        # Test auth endpoints
        print("\n🔑 Testing Auth Endpoints...")
        self.test_auth_me()
        self.test_logout()
        
        # Print summary
        print("\n" + "=" * 50)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed. Check the details above.")
            return 1

def main():
    tester = LivegoodAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())