 
import React from 'react';
import { format } from 'date-fns';

const RecordList = ({ records, onEdit, onShare, onDelete }) => {
  if (records.length === 0) {
    return (
      <div className="records-list">
        <h2>Records</h2>
        <p className="empty-state">No records found. Add your first record above.</p>
      </div>
    );
  }

  return (
    <div className="records-list">
      <h2>Records ({records.length})</h2>
      {records.map(record => (
        <div key={record._id} className="record-card">
          <div className="record-info">
            <h3>{record.name}</h3>
            <p><strong>Contact:</strong> {record.contact}</p>
            <p><strong>Total:</strong> ${record.totalAmount}</p>
            <p><strong>Remaining:</strong> ${record.remainingAmount}</p>
            <p><strong>Paid:</strong> ${record.totalAmount - record.remainingAmount}</p>
            <p><strong>Date:</strong> {format(new Date(record.date), 'MMM dd, yyyy')}</p>
          </div>
          
          <div className="record-actions">
            <button 
              onClick={() => onEdit(record)}
              className="btn-edit"
            >
              Edit
            </button>
            <button 
              onClick={() => onShare(record)}
              className="btn-share"
            >
              Share as Image
            </button>
            <button 
              onClick={() => onDelete(record._id)}
              className="btn-delete"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default RecordList;