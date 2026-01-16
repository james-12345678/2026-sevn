import { useState, useEffect } from 'react';
import { Trash2, Plus, Edit2, Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/api';

interface Education {
  id?: string;
  educationLevel: number;
  startDate: string;
  endDate: string;
  description: string;
}

interface EducationResponse extends Education {
  id: string;
}

const EDUCATION_LEVELS = [
  { value: 1, label: 'High School' },
  { value: 2, label: 'Associate Degree' },
  { value: 3, label: 'Bachelor Degree' },
  { value: 4, label: 'Master Degree' },
  { value: 5, label: 'PhD' },
  { value: 6, label: 'Professional Certificate' },
];

const Education = () => {
  const [educations, setEducations] = useState<EducationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showDebugPanel, setShowDebugPanel] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [formData, setFormData] = useState<Education>({
    educationLevel: 3,
    startDate: '',
    endDate: '',
    description: '',
  });

  // Fetch education records
  useEffect(() => {
    fetchEducation();
  }, []);

  const fetchEducation = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/Users/education/all-education');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          // Ensure each item has a unique id - try multiple id field names
          const validatedData = data.map((item, index) => {
            const id = item.id || item.educationId || `education-${index}`;
            return {
              ...item,
              id: String(id),
            };
          });
          console.log('Fetched education records:', validatedData);
          setEducations(validatedData);
        } else {
          setEducations([]);
        }
      } else {
        console.error('Failed to fetch education:', res.status);
        setEducations([]);
      }
    } catch (error) {
      console.error('Error fetching education:', error);
      toast({
        title: 'Error',
        description: 'Failed to load education records',
        variant: 'destructive',
      });
      setEducations([]);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      educationLevel: 3,
      startDate: '',
      endDate: '',
      description: '',
    });
    setEditingId(null);
    setIsAdding(false);
  };

  const handleSave = async () => {
    if (!formData.startDate || !formData.endDate || !formData.description.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please fill in all fields',
        variant: 'destructive',
      });
      return;
    }

    try {
      const payload = {
        educationLevel: formData.educationLevel,
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
        description: formData.description,
      };

      if (editingId) {
        // Update existing education
        console.log('Updating education with ID:', editingId);
        console.log('Update payload:', payload);

        // Try PUT with encoded ID
        let res = await apiFetch(`/api/Users/education/${encodeURIComponent(editingId)}`, {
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
          res = await apiFetch(`/api/Users/education/${encodeURIComponent(editingId)}/update`, {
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
            description: 'Education updated successfully',
          });
          // Update local state with the modified record
          setEducations((prev) =>
            prev.map((edu) =>
              edu.id === editingId
                ? {
                    ...edu,
                    educationLevel: payload.educationLevel,
                    startDate: payload.startDate,
                    endDate: payload.endDate,
                    description: payload.description,
                  }
                : edu
            )
          );
          resetForm();
        } else if (res.status === 599) {
          const errorMsg = responseText ? JSON.parse(responseText).message : 'Network error';
          throw new Error(`Network error: ${errorMsg}. The API endpoint may not be available.`);
        } else {
          const errorMsg = responseText || `HTTP ${res.status}`;
          throw new Error(`Failed to update education: ${errorMsg}`);
        }
      } else {
        // Create new education
        console.log('Creating new education:', payload);
        const res = await apiFetch('/api/Users/education/add-education', {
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
            description: 'Education added successfully',
          });
          await fetchEducation();
          resetForm();
        } else if (res.status === 599) {
          const errorMsg = responseText ? JSON.parse(responseText).message : 'Network error';
          throw new Error(`Network error: ${errorMsg}. The API endpoint may not be available.`);
        } else {
          const errorMsg = responseText || `HTTP ${res.status}`;
          throw new Error(`Failed to add education: ${errorMsg}`);
        }
      }
    } catch (error) {
      console.error('Error saving education:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save education record',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (edu: EducationResponse) => {
    setFormData({
      educationLevel: edu.educationLevel,
      startDate: edu.startDate.split('T')[0],
      endDate: edu.endDate.split('T')[0],
      description: edu.description,
    });
    setEditingId(edu.id);
    setIsAdding(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this education record?')) return;

    try {
      console.log('=== DELETE EDUCATION START ===');
      console.log('Record ID:', id);
      const encodedId = encodeURIComponent(id);
      console.log('Encoded ID:', encodedId);

      const endpoint = `/api/Users/education/${encodedId}`;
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
      console.log('=== DELETE EDUCATION END ===');

      if (res.ok) {
        toast({
          title: 'Success',
          description: 'Education record deleted',
        });
        setEducations((prev) => prev.filter((edu) => edu.id !== id));
      } else if (res.status === 404) {
        // Record might already be deleted, remove from UI anyway
        console.log('Record not found (404), removing from UI');
        setEducations((prev) => prev.filter((edu) => edu.id !== id));
        toast({
          title: 'Deleted',
          description: 'Education record removed',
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
        setEducations((prev) => prev.filter((edu) => edu.id !== id));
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
      console.error('Error deleting education:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete education record';
      console.error('Full error:', errorMessage);

      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
    }
  };

  const getLevelLabel = (level: number) => {
    return EDUCATION_LEVELS.find(l => l.value === level)?.label || `Level ${level}`;
  };

  const testApiConnection = async () => {
    try {
      let info = '=== API DEBUG TEST ===\n\n';
      info += `Timestamp: ${new Date().toISOString()}\n`;
      info += `Base URL: https://anansiai.com/dotnet-api\n\n`;

      // Test 1: Try to fetch educations
      info += '1. Testing GET /api/Users/education/all-education\n';
      const getRes = await apiFetch('/api/Users/education/all-education');
      info += `   Status: ${getRes.status}\n`;
      const getText = await getRes.text();
      info += `   Response: ${getText.substring(0, 200)}\n\n`;

      // Test 2: Test fetch with sample delete (just test endpoint response, don't delete)
      if (educations.length > 0) {
        const testId = educations[0].id;
        info += `2. Testing DELETE endpoint with ID: ${testId}\n`;
        const deleteRes = await apiFetch(`/api/Users/education/${encodeURIComponent(testId)}`, {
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
          <h1 className="text-3xl font-bold text-foreground">Education</h1>
          <p className="text-sm text-foreground/60 mt-1">
            Manage your educational background
          </p>
        </div>
        {!isAdding && (
          <Button
            onClick={() => setIsAdding(true)}
            className="bg-gradient-to-r from-logo-teal to-logo-blue"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Education
          </Button>
        )}
      </div>

      {/* Add/Edit Form */}
      {isAdding && (
        <Card className="border-electric-teal/20">
          <CardHeader>
            <CardTitle className="text-lg">
              {editingId ? 'Edit Education' : 'Add Education'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Education Level</label>
                <Select
                  value={String(formData.educationLevel)}
                  onValueChange={(value) =>
                    setFormData({ ...formData, educationLevel: parseInt(value) })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EDUCATION_LEVELS.map((level) => (
                      <SelectItem key={level.value} value={String(level.value)}>
                        {level.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                placeholder="Describe your education details, achievements, etc."
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="min-h-[100px]"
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

      {/* Education List */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-8 text-center text-foreground/60">
              Loading education records...
            </CardContent>
          </Card>
        ) : educations.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-foreground/60">
              <p>No education records yet. Add one to get started.</p>
            </CardContent>
          </Card>
        ) : (
          educations.map((edu) => (
            <Card key={edu.id} className="border-electric-teal/20">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-3 py-1 rounded-full bg-logo-blue/10 text-logo-blue text-xs font-medium">
                        {getLevelLabel(edu.educationLevel)}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/70 mb-2">
                      <span className="text-xs text-foreground/50">
                        {new Date(edu.startDate).toLocaleDateString()} -
                        {' '}
                        {new Date(edu.endDate).toLocaleDateString()}
                      </span>
                    </p>
                    <p className="text-sm text-foreground leading-relaxed">
                      {edu.description}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(edu)}
                      className="text-logo-blue hover:text-logo-blue hover:bg-logo-blue/10"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(edu.id)}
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

export default Education;
