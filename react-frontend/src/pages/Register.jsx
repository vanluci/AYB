import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  AcademicCapIcon,
  ArrowLeftIcon,
  UserIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  BuildingLibraryIcon
} from '@heroicons/react/24/outline';
import { getCsrfToken } from '../api/axios';
import api from '../api/axios';

// MinSU Color Scheme
const MinsuColors = {
  primary: '#0B3D2E',
  secondary: '#1E6B52',
  accent: '#2A9375',
  gold: '#D4AF37',
  light: '#F8FAFC',
  dark: '#06281E'
};

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', message: '' });

  const [formData, setFormData] = useState({
    // Step 1: Personal Information
    profilePicture: null,
    firstName: '',
    lastName: '',
    middleName: '',
    email: '',
    password: '',
    confirmPassword: '',
    contactNumber: '',
    gender: '',
    address: '',

    // Step 2: Academic Information
    studentNumber: '',
    batchYear: '',
    program: '',
    department: '',
    diplomaPicture: null,

    // Step 3: Professional Information
    currentEmployment: {
      company: '',
      position: ''
    },
    employmentStatus: '',
    employmentReason: '',
    agreeToTerms: false
  });

  const nextStep = () => {
    // Validate current step before proceeding
    if (step === 1) {
      if (!formData.firstName || !formData.lastName || !formData.email || !formData.password || !formData.contactNumber || !formData.address) {
        setSubmitStatus({ type: 'error', message: 'Please fill in all required fields in Step 1' });
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setSubmitStatus({ type: 'error', message: 'Passwords do not match' });
        return;
      }
    }
    if (step === 2) {
      if (!formData.batchYear || !formData.program || !formData.department) {
        setSubmitStatus({ type: 'error', message: 'Please fill in all required academic fields' });
        return;
      }
    }
    setSubmitStatus({ type: '', message: '' });
    setStep(step + 1);
  };

  const prevStep = () => {
    setSubmitStatus({ type: '', message: '' });
    setStep(step - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.agreeToTerms) {
      setSubmitStatus({ type: 'error', message: 'Please agree to the Terms and Conditions' });
      return;
    }

    if (!formData.employmentStatus) {
      setSubmitStatus({ type: 'error', message: 'Please select your employment status' });
      return;
    }

    if (formData.employmentStatus === 'employed') {
      if (!formData.currentEmployment.company || !formData.currentEmployment.position) {
        setSubmitStatus({ type: 'error', message: 'Please provide your company and position' });
        return;
      }
    }

    setIsLoading(true);
    setSubmitStatus({ type: '', message: '' });

    const payload = new FormData();
    
    // Construct full name
    const fullName = [formData.firstName, formData.middleName, formData.lastName].filter(Boolean).join(' ');
    payload.append('name', fullName);
    payload.append('first_name', formData.firstName);
    payload.append('last_name', formData.lastName);
    if (formData.middleName) payload.append('middle_name', formData.middleName);
    
    payload.append('email', formData.email);
    payload.append('password', formData.password);
    payload.append('password_confirmation', formData.confirmPassword);
    
    // Academic fields
    payload.append('student_number', formData.studentNumber);
    payload.append('batch_year', formData.batchYear);
    payload.append('program', formData.program);
    payload.append('department', formData.department);
    
    // Optional fields
    if (formData.contactNumber) payload.append('phone_number', formData.contactNumber);
    if (formData.address) payload.append('address', formData.address);
    if (formData.gender) payload.append('gender', formData.gender);
    if (formData.employmentStatus) {
      payload.append('employment_status', formData.employmentStatus);
    }
    if (formData.employmentStatus === 'employed') {
      if (formData.currentEmployment?.company) payload.append('current_company', formData.currentEmployment.company);
      if (formData.currentEmployment?.position) payload.append('current_position', formData.currentEmployment.position);
    }
    if (formData.employmentStatus === 'unemployed' && formData.employmentReason) {
      payload.append('employment_reason', formData.employmentReason);
    }
    
    // File uploads
    if (formData.profilePicture) payload.append('profile_picture', formData.profilePicture);
    if (formData.diplomaPicture) payload.append('diploma_picture', formData.diplomaPicture);

    try {
      await getCsrfToken();
      const res = await api.post('/api/v1/register', payload, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setSubmitStatus({ 
        type: 'success', 
        message: 'Registration submitted successfully! Your account is pending admin approval. You will receive an email notification once verified.' 
      });
      
      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
      
    } catch (err) {
      console.error('Registration error:', err);
      const errorMsg = err.response?.data?.message || err.response?.data?.errors || 'Registration failed. Please check your inputs and try again.';
      setSubmitStatus({ 
        type: 'error', 
        message: typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg) 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleNestedChange = (parent, field, value) => {
    setFormData(prev => ({
      ...prev,
      [parent]: { ...prev[parent], [field]: value }
    }));
  };

  const handleFileChange = (field, file) => {
    setFormData(prev => ({ ...prev, [field]: file }));
  };

  const steps = [
    { number: 1, title: 'Personal', description: 'Basic information' },
    { number: 2, title: 'Academic', description: 'Education details' },
    { number: 3, title: 'Professional', description: 'Career information' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
          >
            <ArrowLeftIcon className="w-5 h-5" />
            <span className="font-medium">Back to Home</span>
          </button>
          
          <div 
            className="flex items-center gap-4 p-6 rounded-2xl text-white shadow-xl"
            style={{ background: `linear-gradient(135deg, ${MinsuColors.primary} 0%, ${MinsuColors.secondary} 50%, ${MinsuColors.accent} 100%)` }}
          >
            <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm">
              <AcademicCapIcon className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">MinSU E-YearBook</h1>
              <p className="text-white/90 text-lg">Alumni Registration Portal</p>
            </div>
          </div>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl overflow-hidden"
        >
          {/* Progress Steps */}
          <div className="px-4 pt-4 pb-3 bg-gray-50 border-b border-gray-200">
            <div className="flex items-center justify-center max-w-2xl mx-auto">
              {steps.map((stepItem, index) => (
                <div key={stepItem.number} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all ${
                      step >= stepItem.number 
                        ? 'border-transparent text-white shadow-md' 
                        : 'border-gray-300 text-gray-500 bg-white'
                    }`}
                    style={step >= stepItem.number ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` } : {}}
                    >
                      {step > stepItem.number ? (
                        <CheckCircleIcon className="w-5 h-5" />
                      ) : (
                        <span className="text-sm font-bold">{stepItem.number}</span>
                      )}
                    </div>
                    <div className="mt-1.5 text-center">
                      <div className={`text-xs font-bold ${
                        step >= stepItem.number ? 'text-[var(--minsu-primary)]' : 'text-gray-500'
                      }`} style={{ '--minsu-primary': MinsuColors.primary }}>
                        {stepItem.title}
                      </div>
                      <div className="text-xs text-gray-500">{stepItem.description}</div>
                    </div>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`h-0.5 w-20 mx-3 transition-all ${
                      step > stepItem.number ? 'bg-[var(--minsu-accent)]' : 'bg-gray-300'
                    }`} style={{ '--minsu-accent': MinsuColors.accent }}></div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Form Content */}
          <div className="p-8">
            <form onSubmit={handleSubmit}>
              {/* Step 1: Personal Information */}
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">Personal Information</h2>
                    <p className="text-gray-600">Tell us about yourself for verification</p>
                  </div>

                  {/* Profile Picture Upload */}
                  <div className="flex flex-col items-center mb-6">
                    {!formData.profilePicture && (
                      <div className="w-32 h-32 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full mb-4 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
                        <UserIcon className="w-16 h-16 text-gray-400" />
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange('profilePicture', e.target.files[0])}
                      className="hidden"
                      id="profilePicture"
                    />
                    <label 
                      htmlFor="profilePicture" 
                      className="cursor-pointer px-6 py-3 rounded-xl text-white text-sm font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
                      style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                    >
                      {formData.profilePicture ? `Selected: ${formData.profilePicture.name}` : 'Upload Photo'}
                    </label>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.firstName}
                        onChange={(e) => handleInputChange('firstName', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        placeholder="Enter your first name"
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.lastName}
                        onChange={(e) => handleInputChange('lastName', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        placeholder="Enter your last name"
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Middle Name
                      </label>
                      <input
                        type="text"
                        value={formData.middleName}
                        onChange={(e) => handleInputChange('middleName', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        placeholder="Enter your middle name"
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Gender *
                      </label>
                      <select
                        value={formData.gender}
                        onChange={(e) => handleInputChange('gender', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        disabled={isLoading}
                        required
                      >
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => handleInputChange('email', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                      placeholder="Enter your email"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Contact Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={formData.contactNumber}
                        onChange={(e) => handleInputChange('contactNumber', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        placeholder="e.g., +63 912 345 6789"
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Password *
                      </label>
                      <input
                        type="password"
                        required
                        value={formData.password}
                        onChange={(e) => handleInputChange('password', e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                        placeholder="Create password"
                        disabled={isLoading}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      value={formData.confirmPassword}
                      onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                      placeholder="Confirm your password"
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Complete Address *
                    </label>
                    <textarea
                      required
                      value={formData.address}
                      onChange={(e) => handleInputChange('address', e.target.value)}
                      rows="3"
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all resize-none"
                      placeholder="Enter your complete address including street, city, province, and zip code"
                      disabled={isLoading}
                    />
                  </div>

                  <div className="flex justify-end pt-4">
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={isLoading}
                      className="px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
                      style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                    >
                      Next: Academic Info →
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 2: Academic Information */}
              {step === 2 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">Academic Information</h2>
                    <p className="text-gray-600">Verify your MinSU education details</p>
                  </div>

                  {/* Diploma Picture Upload */}
                  <div className="flex flex-col items-center mb-6">
                    {!formData.diplomaPicture && (
                      <div className="w-40 h-48 bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl mb-4 flex items-center justify-center overflow-hidden">
                        <div className="text-center p-4">
                          <BuildingLibraryIcon className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                          <span className="text-gray-500 text-sm">Diploma Photo</span>
                        </div>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileChange('diplomaPicture', e.target.files[0])}
                      className="hidden"
                      id="diplomaPicture"
                    />
                    <label 
                      htmlFor="diplomaPicture" 
                      className="cursor-pointer px-6 py-3 rounded-xl text-white text-sm font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105"
                      style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                    >
                      {formData.diplomaPicture ? `Selected: ${formData.diplomaPicture.name}` : 'Upload Diploma Photo'}
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Batch Year *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.batchYear}
                      onChange={(e) => handleInputChange('batchYear', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                      placeholder="e.g., 2015-2019 or 2020"
                      disabled={isLoading}
                    />
                    <p className="text-xs text-gray-500 mt-1">Enter your graduation year or year range</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Program / Course *
                    </label>
                    <select
                      required
                      value={formData.program}
                      onChange={(e) => handleInputChange('program', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                      disabled={isLoading}
                    >
                      <option value="">Select Program/Course</option>
                      <option value="Bachelor of Arts in Political Science">Bachelor of Arts in Political Science</option>
                      <option value="Bachelor of Science in Entrepreneurship">Bachelor of Science in Entrepreneurship</option>
                      <option value="Bachelor of Science in Tourism Management">Bachelor of Science in Tourism Management</option>
                      <option value="Bachelor of Science in Hospitality Management">Bachelor of Science in Hospitality Management</option>
                      <option value="Bachelor of Science in Information Technology">Bachelor of Science in Information Technology</option>
                      <option value="Bachelor of Science Computer Engineering">Bachelor of Science Computer Engineering</option>
                      <option value="Bachelor of Science in Fisheries">Bachelor of Science in Fisheries</option>
                      <option value="Bachelor of Secondary Education">Bachelor of Secondary Education</option>
                      <option value="Bachelor of Elementary Education">Bachelor of Elementary Education</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Department / College *
                    </label>
                    <select
                      required
                      value={formData.department}
                      onChange={(e) => handleInputChange('department', e.target.value)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                      disabled={isLoading}
                    >
                      <option value="">Select Department/College</option>
                      <option value="College of Arts and Sciences">College of Arts and Sciences</option>
                      <option value="College of Business and Management">College of Business and Management</option>
                      <option value="College of Computer Studies">College of Computer Studies</option>
                      <option value="College of Criminal Justice Education">College of Criminal Justice Education</option>
                      <option value="College of Teacher Education">College of Teacher Education</option>
                      <option value="Institute of Fisheries">Institute of Fisheries</option>
                    </select>
                  </div>

                  <div className="bg-yellow-50 border-l-4 rounded-lg p-4" style={{ borderColor: MinsuColors.gold }}>
                    <div className="flex items-start">
                      <ExclamationTriangleIcon className="h-6 w-6 text-yellow-600 flex-shrink-0 mt-0.5" />
                      <div className="ml-3">
                        <h3 className="text-sm font-semibold text-yellow-900">Verification Required</h3>
                        <p className="text-sm text-yellow-800 mt-1">
                          Your academic information will be verified by the admin before your account is activated.
                          Please ensure all details match your official records.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={isLoading}
                      className="px-6 py-3 border-2 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50"
                      style={{ borderColor: MinsuColors.primary }}
                    >
                      ← Previous
                    </button>
                    <button
                      type="button"
                      onClick={nextStep}
                      disabled={isLoading}
                      className="px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50"
                      style={{ background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                    >
                      Next: Professional Info →
                    </button>
                  </div>
                </motion.div>
              )}

              {/* Step 3: Professional Information */}
              {step === 3 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  <div className="text-center mb-6">
                    <h2 className="text-3xl font-bold text-gray-900 mb-2">Professional Information</h2>
                    <p className="text-gray-600">Tell us about your current employment status</p>
                  </div>

                  <div>
                    <p className="text-sm font-semibold text-gray-700 mb-3">Employment Status *</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { label: 'Employed', value: 'employed', description: 'Currently working' },
                        { label: 'Unemployed', value: 'unemployed', description: 'Not working at the moment' }
                      ].map((option) => {
                        const isActive = formData.employmentStatus === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => handleInputChange('employmentStatus', option.value)}
                            className={`text-left p-4 rounded-2xl border transition-all ${
                              isActive
                                ? 'border-transparent text-white shadow-lg'
                                : 'border-gray-200 text-gray-700 bg-white'
                            }`}
                            style={
                              isActive
                                ? { background: `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }
                                : {}
                            }
                            disabled={isLoading}
                          >
                            <p className="text-lg font-bold">{option.label}</p>
                            <p className={`text-sm mt-1 ${isActive ? 'text-white/80' : 'text-gray-500'}`}>
                              {option.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                    {!formData.employmentStatus && (
                      <p className="text-xs text-red-500 mt-2">Please select one option</p>
                    )}
                  </div>

                  {formData.employmentStatus === 'employed' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Current Company *
                        </label>
                        <input
                          type="text"
                          value={formData.currentEmployment.company}
                          onChange={(e) => handleNestedChange('currentEmployment', 'company', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                          placeholder="Company name"
                          disabled={isLoading}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Current Position *
                        </label>
                        <input
                          type="text"
                          value={formData.currentEmployment.position}
                          onChange={(e) => handleNestedChange('currentEmployment', 'position', e.target.value)}
                          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all"
                          placeholder="Your position"
                          disabled={isLoading}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {formData.employmentStatus === 'unemployed' && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Reason / Current Focus <span className="font-normal text-gray-500">(optional)</span>
                      </label>
                      <textarea
                        value={formData.employmentReason}
                        onChange={(e) => handleInputChange('employmentReason', e.target.value)}
                        rows="3"
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:border-transparent transition-all resize-none"
                        placeholder="Tell us what you're currently pursuing"
                        disabled={isLoading}
                      />
                    </div>
                  )}

                  <div className="bg-blue-50 border-l-4 border-blue-400 rounded-lg p-4">
                    <div className="flex items-start">
                      <CheckCircleIcon className="h-6 w-6 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="ml-3">
                        <h3 className="text-sm font-semibold text-blue-900">Account Verification Process</h3>
                        <p className="text-sm text-blue-800 mt-1">
                          Your account will be reviewed by the admin. You'll receive an email once verified and approved.
                          Professional information is optional but helps build your alumni profile.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4 mt-6">
                    <div className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        id="agreeToTerms"
                        checked={formData.agreeToTerms}
                        onChange={(e) => handleInputChange('agreeToTerms', e.target.checked)}
                        className="mt-1 w-5 h-5 rounded border-gray-300 focus:ring-2"
                        style={{ accentColor: MinsuColors.accent }}
                        required
                        disabled={isLoading}
                      />
                      <label htmlFor="agreeToTerms" className="text-sm text-gray-700 leading-relaxed">
                        I agree to the Terms and Conditions and confirm that all information provided is accurate and true. 
                        I understand that my account requires admin verification and I may be contacted for additional verification.
                      </label>
                    </div>
                  </div>

                  {/* Status Message */}
                  <AnimatePresence>
                    {submitStatus.message && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className={`p-4 rounded-xl border-l-4 ${
                          submitStatus.type === 'success'
                            ? 'bg-green-50 border-green-500'
                            : 'bg-red-50 border-red-500'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {submitStatus.type === 'success' ? (
                            <CheckCircleIcon className="h-6 w-6 text-green-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <ExclamationTriangleIcon className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" />
                          )}
                          <p className={`text-sm font-medium ${
                            submitStatus.type === 'success' ? 'text-green-800' : 'text-red-800'
                          }`}>
                            {submitStatus.message}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex justify-between pt-4">
                    <button
                      type="button"
                      onClick={prevStep}
                      disabled={isLoading}
                      className="px-6 py-3 border-2 text-gray-700 rounded-xl hover:bg-gray-50 transition-all font-semibold disabled:opacity-50"
                      style={{ borderColor: MinsuColors.primary }}
                    >
                      ← Previous
                    </button>
                    <button
                      type="submit"
                      disabled={!formData.agreeToTerms || isLoading}
                      className="px-8 py-3 rounded-xl text-white font-bold shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      style={{ background: !formData.agreeToTerms ? '#9CA3AF' : `linear-gradient(135deg, ${MinsuColors.primary}, ${MinsuColors.accent})` }}
                    >
                      {isLoading ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Submitting...
                        </>
                      ) : (
                        <>
                          <CheckCircleIcon className="w-5 h-5" />
                          Submit for Verification
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              )}
            </form>

            {/* Switch to Login */}
            <div className="mt-8 pt-6 border-t border-gray-200 text-center">
              <p className="text-gray-600">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  disabled={isLoading}
                  className="font-semibold hover:underline transition-colors disabled:opacity-50"
                  style={{ color: MinsuColors.accent }}
                >
                  Sign in here
                </button>
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
