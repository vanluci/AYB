import React, { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function RequirementsTab({ openStudentProfile }) {
  const [grouped, setGrouped] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '', is_required: true, school: '' });
  const [creating, setCreating] = useState(false);
  const [requirementDefs, setRequirementDefs] = useState([]);
  const [showDefsModal, setShowDefsModal] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get('/api/v1/admin/requirements');
      setGrouped(res.data || {});
      const first = Object.keys(res.data || {})[0] || null;
      setSelectedProgram(first);

      // try load requirement definitions if available
      try {
        const defs = await api.get('/api/v1/admin/requirements/definitions');
        setRequirementDefs(defs.data || []);
      } catch (err) {
        // endpoint may not exist; ignore
      }
    } catch (err) {
      console.error('Failed to load requirements by program', err);
      setGrouped({});
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const programs = Object.keys(grouped || {});

  const fetchDefinitions = async () => {
    try {
      const res = await api.get('/api/v1/admin/requirements/definitions');
      setRequirementDefs(res.data || []);
    } catch (err) {
      console.error('Failed to load requirement definitions', err);
    }
  };

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '', is_active: true });
  const [savingEdit, setSavingEdit] = useState(false);

  function startEdit(def) {
    setEditingId(def.id);
    setEditForm({ name: def.name || '', description: def.description || '', is_active: !!def.is_active });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditForm({ name: '', description: '', is_active: true });
  }

  async function saveEdit(id) {
    setSavingEdit(true);
    try {
      const payload = { name: editForm.name, description: editForm.description, is_active: editForm.is_active };
      const res = await api.patch(`/api/v1/admin/requirements/${id}`, payload);
      // update local list
      setRequirementDefs(prev => prev.map(d => (d.id === id ? res.data : d)));
      setShowDefsModal(false);
      cancelEdit();
    } catch (err) {
      console.error('Failed to save requirement edit', err);
      // keep modal open for retry
    } finally {
      setSavingEdit(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Requirements Submissions</h2>
          <p className="text-gray-600 text-sm mt-1">Students who submitted documents, grouped by program</p>
        </div>
      </div>

      {/* requirement definitions moved to modal to avoid changing main layout */}

      {loading ? (
        <div className="text-center py-12">Loading...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="col-span-1">
            <div className="space-y-2">
              {programs.length === 0 && <div className="text-sm text-gray-500">No submissions yet</div>}
              {programs.map(s => (
                <button key={s} onClick={() => setSelectedProgram(s)} className={`w-full text-left px-4 py-3 rounded-lg border ${selectedProgram === s ? 'bg-blue-50 border-blue-200' : 'hover:bg-gray-50'}`}>
                  <div className="font-medium">{s}</div>
                  <div className="text-xs text-gray-500">{(grouped[s] || []).length} student(s)</div>
                </button>
              ))}

              <div className="flex items-center gap-3">
                <button onClick={() => setShowCreateModal(true)} className="px-4 py-2 bg-green-600 text-white rounded-lg shadow">Create Requirement</button>
                <button onClick={() => { fetchDefinitions(); setShowDefsModal(true); }} className="px-3 py-2 border rounded-lg text-sm">Manage Requirement Types</button>
              </div>
            </div>
          </div>

          <div className="col-span-3">
            {selectedProgram ? (
              <div className="space-y-6">
                {(grouped[selectedProgram] || []).map((student) => (
                  <div key={student.id} className="p-8 border border-gray-100 rounded-2xl flex items-center justify-between bg-white shadow-sm">
                    <div className="min-w-0">
                      <div className="font-semibold text-xl truncate">{student.name}</div>
                      <div className="text-base text-gray-600 mt-1 truncate">{student.email} • {student.program || student.school || 'Unknown'}</div>
                      <div className="text-sm text-gray-500 mt-2">Submitted: <span className="font-medium">{student.submitted_requirements?.length || 0}</span></div>
                      {student.submitted_requirements && student.submitted_requirements.length > 0 && (
                        <div className="mt-3 text-sm text-gray-700 truncate">
                          <strong className="mr-2">Latest:</strong>
                          <span className="font-medium">{student.submitted_requirements[0].requirement?.name || student.submitted_requirements[0].file_name || 'Document'}</span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-3">
                      <button onClick={() => openStudentProfile && openStudentProfile(student.id)} className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow">View</button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500">Select a program to view submitted students.</div>
            )}
          </div>
        </div>
      )}

      {/* Create Requirement Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowCreateModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-lg p-6 w-full max-w-md z-10">
            <h3 className="text-lg font-semibold mb-2">Create Requirement</h3>
            <p className="text-sm text-gray-600 mb-4">Define a new requirement students will submit.</p>

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!createForm.name) return;
              setCreating(true);
              try {
                const res = await api.post('/api/v1/admin/requirements', createForm);
                // If backend returned the created definition, append it; otherwise, create a local fallback
                if (res && res.data) {
                  setRequirementDefs(prev => [res.data, ...(prev || [])]);
                } else {
                  const newDef = {
                    id: Date.now(),
                    name: createForm.name,
                    description: createForm.description,
                    is_required: !!createForm.is_required,
                    school: createForm.school || null,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  };
                  setRequirementDefs(prev => [newDef, ...(prev || [])]);
                }
                // reload grouped submissions so admins see changes there as well
                try { await load(); } catch (e) { /* ignore */ }
                setShowCreateModal(false);
                setCreateForm({ name: '', description: '', is_required: true, school: '' });
              } catch (err) {
                console.error('Create requirement failed', err);
              } finally {
                setCreating(false);
              }
            }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Requirement Name</label>
                <input value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className="mt-1 w-full border rounded-md p-2" placeholder="e.g. Certificate of Enrolment (COE)" required />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} className="mt-1 w-full border rounded-md p-2" rows={3} />
              </div>

              <div>
                <label className="inline-flex items-center">
                  <input type="checkbox" checked={createForm.is_required} onChange={(e) => setCreateForm({ ...createForm, is_required: e.target.checked })} className="mr-2" />
                  <span className="text-sm">Required</span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">School (optional)</label>
                <input value={createForm.school} onChange={(e) => setCreateForm({ ...createForm, school: e.target.value })} className="mt-1 w-full border rounded-md p-2" placeholder="Leave blank for all schools" />
              </div>

              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setShowCreateModal(false)} className="px-4 py-2 bg-gray-100 rounded-md">Cancel</button>
                <button type="submit" disabled={creating} className="px-4 py-2 bg-green-600 text-white rounded-md">{creating ? 'Creating...' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Requirement Types Modal */}
      {showDefsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowDefsModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-lg p-8 w-full max-w-4xl z-10">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold mb-1">Requirement Types</h3>
                <p className="text-sm text-gray-600">All requirement definitions created by admins.</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={fetchDefinitions} className="px-3 py-2 bg-gray-100 rounded-md text-sm">Refresh</button>
                <button onClick={() => setShowDefsModal(false)} className="px-3 py-2 bg-gray-50 border rounded-md text-sm">Close</button>
              </div>
            </div>

            <div className="mt-4">
              {requirementDefs.length === 0 ? (
                <div className="text-sm text-gray-500">No requirement types found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full table-auto text-sm">
                    <thead>
                      <tr className="text-left">
                        <th className="px-4 py-3 text-base font-medium">Name</th>
                        <th className="px-4 py-3 text-base font-medium">Description</th>
                        <th className="px-4 py-3 text-base font-medium">Scope</th>
                        <th className="px-4 py-3 text-base font-medium">Status</th>
                        <th className="px-4 py-3 text-base font-medium">Created</th>
                        <th className="px-4 py-3 text-base font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requirementDefs.map((d) => (
                        <tr key={d.id} className="border-t">
                          <td className="px-6 py-5 align-top w-1/4">
                            {editingId === d.id ? (
                              <input className="w-full border rounded-md p-2" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                            ) : (
                              <div className="font-medium text-base">{d.name}</div>
                            )}
                          </td>
                          <td className="px-6 py-5 align-top w-2/4">
                            {editingId === d.id ? (
                              <textarea className="w-full border rounded-md p-2" rows={3} value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
                            ) : (
                              <div className="text-sm text-gray-600">{d.description}</div>
                            )}
                          </td>
                          <td className="px-6 py-5 align-top text-sm text-gray-600 w-1/6">{d.school ? `School: ${d.school}` : 'All schools'}</td>
                          <td className="px-6 py-5 align-top">
                            {editingId === d.id ? (
                              <label className="inline-flex items-center"><input type="checkbox" className="mr-2" checked={editForm.is_active} onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })} /> Active</label>
                            ) : (
                              <span className="text-sm text-gray-600">{d.is_active ? 'Active' : 'Inactive'}</span>
                            )}
                          </td>
                          <td className="px-6 py-5 align-top text-xs text-gray-400">{new Date(d.created_at).toLocaleString()}</td>
                          <td className="px-6 py-5 align-top space-x-3">
                            {editingId === d.id ? (
                              <>
                                <button disabled={savingEdit} onClick={() => saveEdit(d.id)} className="px-4 py-2 bg-green-600 text-white rounded-md">{savingEdit ? 'Saving...' : 'Save'}</button>
                                <button disabled={savingEdit} onClick={cancelEdit} className="px-4 py-2 bg-gray-100 rounded-md">Cancel</button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => startEdit(d)} className="px-4 py-2 bg-blue-600 text-white rounded-md">Edit</button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
