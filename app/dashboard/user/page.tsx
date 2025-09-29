"use client";

import { useEffect, useState } from "react";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Avatar } from "@heroui/avatar";

interface User {
  id: string;
  email: string;
  name: string | null;
}

export default function UserPage() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '' });

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const response = await fetch('/api/auth/status');
      const data = await response.json();
      if (data.authenticated) {
        setUser(data.user);
        setFormData({ name: data.user.name || '', email: data.user.email });
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    // This would typically make an API call to update user data
    console.log('Saving user data:', formData);
    setIsEditing(false);
  };

  if (isLoading) {
    return (
      <div className="flex-1 bg-black flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-black relative overflow-hidden">
      {/* Subtle background grid for consistency */}
      <div className="absolute inset-0 opacity-2">
        <div className="absolute top-1/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-orange-500/60 to-transparent"></div>
        <div className="absolute top-3/4 left-0 w-full h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent"></div>
        <div className="absolute top-0 left-1/4 w-px h-full bg-gradient-to-b from-transparent via-orange-400/40 to-transparent"></div>
        <div className="absolute top-0 right-1/4 w-px h-full bg-gradient-to-b from-transparent via-red-400/40 to-transparent"></div>
      </div>

      <div className="relative z-10">
        {/* Main User Content */}
        <main className="container mx-auto px-6 py-8 max-w-4xl">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">User Profile</h1>
            <p className="text-gray-400">Manage your account settings and preferences.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Profile Card */}
            <div className="lg:col-span-1">
              <Card className="bg-gray-900/50 border border-gray-800">
                <CardBody className="text-center p-6">
                  <Avatar
                    className="mx-auto mb-4"
                    size="lg"
                    name={user?.name || user?.email || "User"}
                    src={`https://i.pravatar.cc/150?u=${user?.email || 'user@example.com'}`}
                  />
                  <h3 className="text-xl font-semibold text-white mb-2">
                    {user?.name || 'User'}
                  </h3>
                  <p className="text-gray-400 mb-4">{user?.email}</p>
                  <Button
                    className="bg-gradient-to-r from-orange-500 to-red-500 text-white"
                    size="sm"
                    onClick={() => setIsEditing(!isEditing)}
                  >
                    {isEditing ? 'Cancel' : 'Edit Profile'}
                  </Button>
                </CardBody>
              </Card>
            </div>

            {/* Profile Details */}
            <div className="lg:col-span-2">
              <Card className="bg-gray-900/50 border border-gray-800">
                <CardHeader>
                  <h3 className="text-lg font-semibold text-white">Profile Information</h3>
                </CardHeader>
                <CardBody className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Full Name
                    </label>
                    {isEditing ? (
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter your full name"
                        className="bg-gray-800"
                      />
                    ) : (
                      <p className="text-white">{user?.name || 'Not set'}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      Email Address
                    </label>
                    {isEditing ? (
                      <Input
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Enter your email"
                        className="bg-gray-800"
                        type="email"
                      />
                    ) : (
                      <p className="text-white">{user?.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">
                      User ID
                    </label>
                    <p className="text-gray-500 font-mono text-sm">{user?.id}</p>
                  </div>

                  {isEditing && (
                    <div className="flex gap-4 pt-4">
                      <Button
                        className="bg-gradient-to-r from-orange-500 to-red-500 text-white"
                        onClick={handleSave}
                      >
                        Save Changes
                      </Button>
                      <Button
                        variant="bordered"
                        className="border-gray-600 text-gray-400"
                        onClick={() => setIsEditing(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </CardBody>
              </Card>

              {/* Account Settings */}
              <Card className="bg-gray-900/50 border border-gray-800 mt-6">
                <CardHeader>
                  <h3 className="text-lg font-semibold text-white">Account Settings</h3>
                </CardHeader>
                <CardBody className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-white font-medium">Two-Factor Authentication</h4>
                      <p className="text-gray-400 text-sm">Add an extra layer of security to your account</p>
                    </div>
                    <Button size="sm" variant="bordered" className="border-gray-600 text-gray-400">
                      Enable
                    </Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-white font-medium">Email Notifications</h4>
                      <p className="text-gray-400 text-sm">Receive updates about your projects and deployments</p>
                    </div>
                    <Button size="sm" variant="bordered" className="border-gray-600 text-gray-400">
                      Configure
                    </Button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-white font-medium">API Keys</h4>
                      <p className="text-gray-400 text-sm">Manage your API keys for programmatic access</p>
                    </div>
                    <Button size="sm" variant="bordered" className="border-gray-600 text-gray-400">
                      Manage
                    </Button>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}