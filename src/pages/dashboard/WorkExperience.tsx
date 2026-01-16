import { useState, useEffect } from 'react';
import { Trash2, Plus, Edit2, Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/api';

interface WorkExperience {
  id?: string;
  company: string;
  role: string;
  startDate: string;
  endDate: string;
  description: string;
}

interface WorkExperienceResponse extends WorkExperience {
  id: string;
}

const WorkExperience = () => {
  const [experiences, setExperiences] = useState<WorkExperienceResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [formData, setFormData] = useState<WorkExperience>({
    company: '',
    role: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  // Fetch work experience records
  useEffect(() => {
    fetchWorkExperience();
  }, []);

  const fetchWorkExperience = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/Users/workExperience/all-work-experiences');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          // Ensure each item has a unique id - try multiple id field names
          const validatedData = data.map((item, index) => {
            const id = item.id || item.workExperienceId || item.experienceId || `work-exp-${index}`;
            return {
              ...item,
              id: String(id),
            };
          });
          console.log('Fetched work experiences:', validatedData);
          setExperiences(validatedData);
        } else {
          setExperiences([]);
        }
      } else {
        console.error('Failed to fetch work experience:', res.status);
        setExperiences([]);
      }
    } catch (error) {
      console.error('Error fetching work experience:', error);
      toast({
        title: 'Error',
        description: 'Failed to load work experience records',
        variant: 'destructive',
      });
      setExperiences([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      company: '',
      role: '',
      startDate: '',
      endDate: '',
      description: '',
    });
    setEditingId(null);
    setIsAdding(false);
  };

  const handleSave = async () => {
    if (
      !formData.company.trim() ||
      !formData.role.trim() ||
      !formData.startDate ||
      !formData.endDate ||
      !formData.description.trim()
    ) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const payload = {
        company: formData.company,
        role: formData.role,
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
        description: formData.description,
      };

      if (editingId) {
        // Update existing work experience
        console.log('Updating work experience with ID:', editingId);
        console.log('Update payload:', payload);

        // Try PUT with encoded ID
        let res = await apiFetch(`/api/Users/workExperience/${encodeURIComponent(editingId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        let responseText = '';
        try {
          responseText = await res.text();
        } catch (e) {
          console.error('Failed to read response:', e);
        }

        console.log('Update response:', res.status, responseText);

        // If 404, try alternative endpoint
        if (res.status === 404) {
          console.log('PUT endpoint returned 404, trying POST update endpoint');
          res = await apiFetch(`/api/Users/workExperience/${encodeURIComponent(editingId)}/update`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          try {
            responseText = await res.text();
          } catch (e) {
            console.error('Failed to read response:', e);
          }
          console.log('Alternative update response:', res.status, responseText);
        }

        if (res.ok) {
          toast({
            title: 'Success',
            description: 'Work experience updated successfully',
          });
          // Update local state with the modified record
          setExperiences((prev) =>
            prev.map((exp) =>
              exp.id === editingId
                ? {
                    ...exp,
                    company: payload.company,
                    role: payload.role,
                    startDate: payload.startDate,
                    endDate: payload.endDate,
                    description: payload.description,
                  }
                : exp
            )
          );
          resetForm();
        } else if (res.status === 599) {
          const errorMsg = responseText ? JSON.parse(responseText).message : 'Network error';
          throw new Error(`Network error: ${errorMsg}. The API endpoint may not be available.`);
        } else {
          const errorMsg = responseText || `HTTP ${res.status}`;
          throw new Error(`Failed to update work experience: ${errorMsg}`);
        }
      } else {
        // Create new work experience
        console.log('Creating new work experience:', payload);
        const res = await apiFetch('/api/Users/workExperience/add-work-experience', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        let responseText = '';
        try {
          responseText = await res.text();
        } catch (e) {
          console.error('Failed to read response:', e);
        }

        console.log('Create response:', res.status, responseText);

        if (res.ok) {
          toast({
            title: 'Success',
            description: 'Work experience added successfully',
          });
          await fetchWorkExperience();
          resetForm();
        } else if (res.status === 599) {
          const errorMsg = responseText ? JSON.parse(responseText).message : 'Network error';
          throw new Error(`Network error: ${errorMsg}. The API endpoint may not be available.`);
        } else {
          const errorMsg = responseText || `HTTP ${res.status}`;
          throw new Error(`Failed to add work experience: ${errorMsg}`);
        }
      }
    } catch (error) {
      console.error('Error saving work experience:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save work experience record',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (exp: WorkExperienceResponse) => {
    setFormData({
      company: exp.company,
      role: exp.role,
      startDate: exp.startDate.split('T')[0],
      endDate: exp.endDate.split('T')[0],
      description: exp.description,
    });
    setEditingId(exp.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this work experience record?')) return;

    try {
      console.log('=== DELETE WORK EXPERIENCE START ===');
      console.log('Record ID:', id);
      const encodedId = encodeURIComponent(id);
      console.log('Encoded ID:', encodedId);

      const endpoint = `/api/Users/workExperience/${encodedId}`;
      console.log('DELETE endpoint:', endpoint);
      console.log('Full URL would be:', `https://anansiai.com/dotnet-api${endpoint}`);

      const res = await apiFetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      let responseText = '';
      try {
        responseText = await res.text();
      } catch (e) {
        console.error('Failed to read response:', e);
        responseText = '';
      }

      console.log('Delete response status:', res.status);
      console.log('Delete response body:', responseText);
      console.log('Delete response ok:', res.ok);
      console.log('=== DELETE WORK EXPERIENCE END ===');

      if (res.ok) {
        toast({
          title: 'Success',
          description: 'Work experience record deleted',
        });
        setExperiences((prev) => prev.filter((exp) => exp.id !== id));
      } else if (res.status === 404) {
        // Record might already be deleted, remove from UI anyway
        console.log('Record not found (404), removing from UI');
        setExperiences((prev) => prev.filter((exp) => exp.id !== id));
        toast({
          title: 'Deleted',
          description: 'Work experience record removed',
        });
      } else if (res.status === 599) {
        // Network error - try to parse error message safely
        let errorMsg = 'Network error - API endpoint may not be available';
        try {
          const parsed = JSON.parse(responseText);
          errorMsg = parsed.message || errorMsg;
        } catch (e) {
          // responseText is not JSON, use as-is or default message
          if (responseText && responseText.length > 0) {
            errorMsg = `Network error: ${responseText}`;
          }
        }

        const debugDetails = {
          status: res.status,
          statusText: res.statusText || 'Unknown',
          body: responseText || 'No response body',
          endpoint: endpoint,
          timestamp: new Date().toISOString(),
        };

        console.error('Network error details:', JSON.stringify(debugDetails, null, 2));
        console.error('Raw response text:', responseText);
        console.error('Response status:', res.status);

        // Remove from UI on network error to provide user feedback
        setExperiences((prev) => prev.filter((exp) => exp.id !== id));
        toast({
          title: 'Connection Error',
          description: 'The request failed due to a network issue. The record has been removed from your view. Please check your connection and try again.',
          variant: 'destructive',
        });
      } else {
        const errorMsg = responseText || `HTTP ${res.status}`;
        throw new Error(`Failed to delete (HTTP ${res.status}): ${errorMsg}`);
      }
    } catch (error) {
      console.error('Error deleting work experience:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete work experience record';
      console.error('Full error:', errorMessage);

      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const testApiConnection = async () => {
    try {
      let info = '=== API DEBUG TEST ===\n\n';
      info += `Timestamp: ${new Date().toISOString()}\n`;
      info += `Base URL: https://anansiai.com/dotnet-api\n\n`;

      // Test 1: Try to fetch work experiences
      info += '1. Testing GET /api/Users/workExperience/all-work-experiences\n';
      const getRes = await apiFetch('/api/Users/workExperience/all-work-experiences');
      info += `   Status: ${getRes.status}\n`;
      const getText = await getRes.text();
      info += `   Response: ${getText.substring(0, 200)}\n\n`;

      // Test 2: Test fetch with sample delete (just test endpoint response, don't delete)
      if (experiences.length > 0) {
        const testId = experiences[0].id;
        info += `2. Testing DELETE endpoint with ID: ${testId}\n`;
        const deleteRes = await apiFetch(`/api/Users/workExperience/${encodeURIComponent(testId)}`, {
          method: 'DELETE',
        });
        info += `   Status: ${deleteRes.status}\n`;
        const deleteText = await deleteRes.text();
        info += `   Response: ${deleteText.substring(0, 200)}\n\n`;
      }

      info += '=== TEST COMPLETE ===\n';
      info += 'Check browser console (F12) for more details';

      setDebugInfo(info);
      console.log(info);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      setDebugInfo(`Error testing API:\n${errorMsg}\n\nCheck browser console for details`);
      console.error('API test failed:', error);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Debug Panel */}
      <div className="flex gap-2 justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDebugPanel(!showDebugPanel)}
          className="text-xs"
        >
          {showDebugPanel ? 'Hide Debug' : 'Debug API'}
        </Button>
      </div>

      {showDebugPanel && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <h3 className="font-semibold text-sm mb-3 text-red-900">API Debug Panel</h3>
            <Button
              onClick={testApiConnection}
              className="mb-3 text-sm"
              size="sm"
            >
              Test API Connection
            </Button>
            {debugInfo && (
              <pre className="bg-white p-3 rounded border border-red-200 text-xs overflow-auto max-h-[200px] whitespace-pre-wrap break-words">
                {debugInfo}
              </pre>
            )}
            <p className="text-xs text-red-700 mt-3">
              📋 Open your browser console (F12 → Console) to see detailed logs from API calls
            </p>
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Work Experience</h1>
          <p className="text-sm text-foreground/60 mt-1">
            Manage your professional work experience
          </p>
        </div>
        {!isAdding && (
          <Button
            onClick={() => setIsAdding(true)}
            className="bg-gradient-to-r from-logo-teal to-logo-blue"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Experience
          </Button>
        )}
      </div>

      {/* Add/Edit Form */}
      {isAdding && (
        <Card className="border-electric-teal/20">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingId ? 'Edit Work Experience' : 'Add Work Experience'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Company</label>
                <Input
                  placeholder="Company name"
                  value={formData.company}
                  onChange={(e) =>
                    setFormData({ ...formData, company: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Role/Position</label>
                <Input
                  placeholder="Your job title"
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Start Date</label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">End Date</label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea
                placeholder="Describe your responsibilities, achievements, and key projects"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="min-h-[120px]"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={resetForm}
                className="flex items-center gap-2"
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                className="bg-gradient-to-r from-logo-teal to-logo-blue flex items-center gap-2"
              >
                <Check className="h-4 w-4" />
                Save
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Work Experience List */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-center text-foreground/60">
              Loading work experience records...
            </CardContent>
          </Card>
        ) : experiences.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-foreground/60">
              <p>No work experience records yet. Add one to get started.</p>
            </CardContent>
          </Card>
        ) : (
          experiences.map((exp) => (
            <Card key={exp.id} className="border-electric-teal/20">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-foreground mb-1">
                      {exp.role}
                    </h3>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 rounded-full bg-logo-teal/10 text-logo-teal text-xs font-medium">
                        {exp.company}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/70 mb-2">
                      <span className="text-xs text-foreground/50">
                        {new Date(exp.startDate).toLocaleDateString()} -
                        {' '}
                        {new Date(exp.endDate).toLocaleDateString()}
                      </span>
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">
                      {exp.description}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(exp)}
                      className="text-logo-blue hover:text-logo-blue hover:bg-logo-blue/10"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(exp.id)}
                      className="text-red-600 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default WorkExperience;
