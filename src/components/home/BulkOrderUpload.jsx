import React, { useState, useRef } from 'react';
import { MdCloudUpload, MdCheckCircle, MdError, MdClose } from 'react-icons/md';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';

const BulkOrderUpload = ({ isModal = false, onClose }) => {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [guestContact, setGuestContact] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, success, error
  const [errorMessage, setErrorMessage] = useState('');
  
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type.startsWith('image/')) {
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setStatus('idle');
    } else {
      setErrorMessage('Please select a valid image file.');
      setStatus('error');
    }
  };

  const handleClearFile = () => {
    setFile(null);
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setStatus('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    if (!user && !guestContact) {
      setErrorMessage('Please provide an email or phone number so we can contact you.');
      setStatus('error');
      return;
    }

    setIsUploading(true);
    setStatus('idle');

    const formData = new FormData();
    formData.append('image', file);
    if (customerNotes) formData.append('customerNotes', customerNotes);
    if (!user && guestContact) formData.append('guestContactInfo', guestContact);

    try {
      await api.post('/bulk-orders', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setStatus('success');
      setFile(null);
      setPreview(null);
      setCustomerNotes('');
      setGuestContact('');
    } catch (error) {
      console.error('Upload failed:', error);
      setStatus('error');
      setErrorMessage(error.response?.data?.error || 'Failed to upload order. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className={isModal ? "bg-white p-6" : "bg-white py-12 border-t border-gray-100"}>
      <div className={isModal ? "w-full" : "container mx-auto px-4 max-w-4xl"}>
        {isModal && (
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:bg-gray-100 p-2 rounded-full">
            <MdClose className="h-6 w-6" />
          </button>
        )}
        <div className="text-center mb-8">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#1B365D] mb-3 tracking-tight">Quick Bulk Order</h2>
          <p className="text-[#1B365D]/70 max-w-2xl mx-auto text-sm md:text-base leading-relaxed">
            Don't have time to search for individual items? Simply take a picture of your handwritten or printed required items list and upload it here. Our team will process it for you.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100">
          {status === 'success' ? (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-6">
                <MdCheckCircle className="h-10 w-10 text-green-500" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3 tracking-tight">Order Received Successfully!</h3>
              <p className="text-gray-500 mb-8 max-w-md mx-auto">Our team is reviewing your list and will contact you shortly to confirm the order details.</p>
              <button 
                onClick={() => setStatus('idle')}
                className="px-8 py-3 bg-gradient-to-br from-secondary-500 to-secondary-700 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-secondary-600/40 hover:-translate-y-0.5 transition-all duration-300"
              >
                Submit Another List
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="mb-7">
                <label className="block text-sm font-semibold text-[#1B365D] mb-3">Upload Order Image</label>
                {!preview ? (
                  <div 
                    className="group border-2 border-dashed border-gray-300 hover:border-secondary-500 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer bg-gray-50/50 hover:bg-secondary-50/30 transition-all duration-300"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <div className="bg-white p-4 rounded-full mb-4 shadow-sm group-hover:scale-110 group-hover:shadow-md transition-all duration-300">
                      <MdCloudUpload className="h-8 w-8 text-secondary-500" />
                    </div>
                    <p className="text-[#1B365D] font-bold mb-1 group-hover:text-secondary-700 transition-colors text-lg">Click to upload your image</p>
                    <p className="text-xs text-[#1B365D]/60 font-medium mt-1">Supports JPG, PNG, WEBP (Max 10MB)</p>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileSelect} 
                      accept="image/*" 
                      className="hidden" 
                    />
                  </div>
                ) : (
                  <div className="relative rounded-lg overflow-hidden border border-gray-200">
                    <img src={preview} alt="Order Preview" className="w-full h-64 object-contain bg-gray-100" />
                    <button 
                      type="button"
                      onClick={handleClearFile}
                      className="absolute top-2 right-2 bg-white rounded-full p-1 shadow-md hover:bg-gray-100"
                    >
                      <MdClose className="h-5 w-5 text-gray-600" />
                    </button>
                  </div>
                )}
              </div>

              {!user && (
                <div className="mb-5">
                  <label htmlFor="guestContact" className="block text-sm font-semibold text-[#1B365D] mb-2">Email or Phone Number *</label>
                  <input
                    type="text"
                    id="guestContact"
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="So we can contact you about your order"
                    className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 outline-none transition-all duration-200"
                    required
                  />
                </div>
              )}

              <div className="mb-7">
                <label htmlFor="notes" className="block text-sm font-semibold text-[#1B365D] mb-2">Additional Notes <span className="text-[#1B365D]/50 font-normal">(Optional)</span></label>
                <textarea
                  id="notes"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Any specific brands, quantities, or instructions..."
                  rows="3"
                  className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-secondary-500/20 focus:border-secondary-500 outline-none transition-all duration-200 resize-none"
                ></textarea>
              </div>

              {status === 'error' && (
                <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md flex items-start">
                  <MdError className="h-5 w-5 mr-2 mt-0.5 flex-shrink-0" />
                  <span className="text-sm">{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={!file || isUploading}
                className={`w-full py-3.5 rounded-xl font-bold text-white transition-all duration-300 relative overflow-hidden group ${
                  !file || isUploading 
                    ? 'bg-gray-200 text-gray-400 cursor-not-allowed' 
                    : 'bg-gradient-to-br from-secondary-500 to-secondary-700 shadow-[0_4px_15px_-3px_rgba(220,38,38,0.4)] hover:shadow-[0_8px_25px_-5px_rgba(220,38,38,0.5)] hover:-translate-y-0.5'
                }`}
              >
                {file && !isUploading && (
                  <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-[150%] skew-x-[-25deg] group-hover:translate-x-[250%] transition-transform duration-1000 ease-out" />
                )}
                <span className="relative z-10 flex items-center justify-center gap-2 drop-shadow-sm">
                  {isUploading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Uploading...
                    </>
                  ) : 'Submit Order List'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkOrderUpload;
