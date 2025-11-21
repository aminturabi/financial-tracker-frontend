 
import React from 'react';

const RecordForm = ({ formData, setFormData, onSubmit, editingId, onCancelEdit }) => {
  return (
    <form onSubmit={onSubmit} className="record-form">
      <h2>{editingId ? 'Edit Record' : 'Add New Record'}</h2>
      
      <input
        type="text"
        placeholder="Name"
        value={formData.name}
        onChange={(e) => setFormData({...formData, name: e.target.value})}
        required
      />
      
      <input
        type="text"
        placeholder="Contact"
        value={formData.contact}
        onChange={(e) => setFormData({...formData, contact: e.target.value})}
        required
      />
      
      <input
        type="number"
        placeholder="Total Amount"
        value={formData.totalAmount}
        onChange={(e) => setFormData({...formData, totalAmount: e.target.value})}
        required
      />
      
      <input
        type="number"
        placeholder="Remaining Amount"
        value={formData.remainingAmount}
        onChange={(e) => setFormData({...formData, remainingAmount: e.target.value})}
        required
      />
      
      <input
        type="date"
        value={formData.date}
        onChange={(e) => setFormData({...formData, date: e.target.value})}
        required
      />
      
      <button type="submit" className="btn-primary">
        {editingId ? 'Update Record' : 'Add Record'}
      </button>
      
      {editingId && (
        <button 
          type="button" 
          className="btn-secondary"
          onClick={onCancelEdit}
        >
          Cancel Edit
        </button>
      )}
    </form>
  );
};

export default RecordForm;