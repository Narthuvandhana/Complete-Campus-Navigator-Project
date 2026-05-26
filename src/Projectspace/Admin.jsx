// Admin.jsx
import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import styles from './admin.module.css';

const searchFields = [
  { label: 'Hall Ticket', value: 'hallTicket' },
  { label: 'Name', value: 'name' },
  { label: 'Exam', value: 'exam' },
  { label: 'Block', value: 'block' },
  { label: 'Room', value: 'room' },
  { label: 'Date', value: 'date' }
];

const AdminPage = () => {
  const [formData, setFormData] = useState({ hallTicket: '', name: '', exam: '', block: '', room: '', date: '' });
  const [entries, setEntries] = useState([]);
  const [excelFile, setExcelFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [message, setMessage] = useState('');
  const [showData, setShowData] = useState(false);
  const [searchBy, setSearchBy] = useState('name');
  const [searchQuery, setSearchQuery] = useState('');
  const [editId, setEditId] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkEdit, setShowBulkEdit] = useState(false);
  const [bulkEditValues, setBulkEditValues] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => { fetchEntries(); }, []);

  const fetchEntries = async () => {
    const res = await fetch('http://localhost:5000/api/entries');
    const data = await res.json();
    setEntries(data);
  };

  const handleFormChange = e => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleManualSubmit = async e => {
    e.preventDefault();
    if (!formData.date) {
      setMessage('Please select a valid date.');
      return;
    }
    const data = new FormData();
    Object.entries(formData).forEach(([k, v]) => data.append(k, v));
    if (imageFile) data.append('photo', imageFile);

    const res = await fetch('http://localhost:5000/api/manual-entry', { method: 'POST', body: data });
    setMessage(await res.text());
    fetchEntries();
    setFormData({ hallTicket: '', name: '', exam: '', block: '', room: '', date: '' });
  };

  const handleExcelSubmit = async e => {
    e.preventDefault();
    const data = new FormData();
    data.append('file', excelFile);
    const res = await fetch('http://localhost:5000/api/upload-excel', { method: 'POST', body: data });
    setMessage(await res.text());
    fetchEntries();
  };

  const filtered = entries.filter(entry => {
    if (searchBy === 'date') {
      const [day, month, year] = entry.date.split('-');
      const formattedDate = `${year}-${month}-${day}`;
      return formattedDate === searchQuery;
    }
    return entry[searchBy]?.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const currentEntries = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const deleteEntry = async id => {
    await fetch(`http://localhost:5000/api/entry/${id}`, { method: 'DELETE' });
    fetchEntries();
  };

  const handleEdit = entry => {
    setEditId(entry._id);
    setFormData(entry);
  };

  const cancelEdit = () => {
    setEditId(null);
    setFormData({ hallTicket: '', name: '', exam: '', block: '', room: '', date: '' });
  };

  const saveEdit = async () => {
    await fetch(`http://localhost:5000/api/entry/${editId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });
    setEditId(null);
    fetchEntries();
  };

  const toggleSelect = id => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const deleteSelected = async () => {
    for (const id of selectedIds) {
      await fetch(`http://localhost:5000/api/entry/${id}`, { method: 'DELETE' });
    }
    setSelectedIds([]);
    fetchEntries();
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    autoTable(doc, {
      head: [['Hall Ticket', 'Name', 'Exam', 'Block', 'Room', 'Date']],
      body: filtered.map(e => [e.hallTicket, e.name, e.exam, e.block, e.room, e.date])
    });
    doc.save('filtered_data.pdf');
  };

  const handleBulkEdit = async () => {
    for (const id of selectedIds) {
      await fetch(`http://localhost:5000/api/entry/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bulkEditValues)
      });
    }
    setShowBulkEdit(false);
    setSelectedIds([]);
    setBulkEditValues({});
    fetchEntries();
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Admin Panel</h1>

      {/* Manual Entry Form */}
      <form onSubmit={handleManualSubmit} className={styles.form}>
        {['hallTicket', 'name', 'exam', 'block', 'room'].map(field => (
          <input key={field} name={field} value={formData[field]} placeholder={field} onChange={handleFormChange} required />
        ))}
        <input type="date" name="date" value={formData.date} onChange={handleFormChange} required />
        <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files[0])} />
        <button type="submit" className={styles.button}>Submit</button>
      </form>

      {/* Excel Upload */}
      <form onSubmit={handleExcelSubmit} className={styles.form}>
        <input type="file" accept=".xlsx" onChange={e => setExcelFile(e.target.files[0])} />
        <button type="submit" className={styles.button}>Upload Excel</button>
      </form>

      {/* Controls */}
      <div style={{ textAlign: 'center' }}>
        <button className={styles.button} onClick={() => setShowData(!showData)}>
          {showData ? 'Hide Data' : 'Show Data'}
        </button>
        {showData && <button onClick={exportToPDF} className={styles.button}>Download PDF</button>}
      </div>

      {/* Filters */}
      {showData && (
        <div className={styles.filters}>
          <select value={searchBy} onChange={e => setSearchBy(e.target.value)}>
            {searchFields.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>

          {searchBy === 'date' ? (
            <input
              type="date"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          ) : (
            <input
              placeholder="Search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          )}
        </div>
      )}

      {/* Table */}
      {showData && (
        <>
          <table className={styles.table}>
            <thead>
              <tr>
                <th><input type="checkbox" onChange={e =>
                  setSelectedIds(e.target.checked ? filtered.map(e => e._id) : [])} /></th>
                <th>Photo</th>
                <th>Hall Ticket</th>
                <th>Name</th>
                <th>Exam</th>
                <th>Block</th>
                <th>Room</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentEntries.map(entry => (
                <tr key={entry._id}>
                  <td><input type="checkbox" checked={selectedIds.includes(entry._id)} onChange={() => toggleSelect(entry._id)} /></td>
                  <td>{entry.photo ? <img src={`http://localhost:5000${entry.photo}`} className={styles.photo} alt="pic" /> : 'No photo'}</td>
                  {['hallTicket', 'name', 'exam', 'block', 'room', 'date'].map(field => (
                    <td key={field}>
                      {editId === entry._id
                        ? <input name={field} value={formData[field]} onChange={handleFormChange} />
                        : entry[field]}
                    </td>
                  ))}
                  <td className={styles.actionCell}>
                    {editId === entry._id ? (
                      <>
                        <button className={styles.button} onClick={saveEdit}>Save</button>
                        <button className={`${styles.button} ${styles.closeBtn}`} onClick={cancelEdit}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className={styles.button} onClick={() => handleEdit(entry)}>Edit</button>
                        <button className={`${styles.button} ${styles.closeBtn}`} onClick={() => deleteEntry(entry._id)}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          <div className={styles.pagination}>
            <button onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}>Previous</button>
            {[...Array(totalPages)].map((_, idx) => (
              <button key={idx + 1} onClick={() => setCurrentPage(idx + 1)}
                className={currentPage === idx + 1 ? styles.activePage : ''}>
                {idx + 1}
              </button>
            ))}
            <button onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}>Next</button>
          </div>
        </>
      )}

      {/* Bulk Actions */}
      {selectedIds.length > 0 && (
        <div className={styles.bulkActions}>
          <p><strong>{selectedIds.length} selected</strong></p>
          <button onClick={() => setShowBulkEdit(true)} className={styles.button}>Bulk Edit</button>
          <button onClick={deleteSelected} className={`${styles.button} ${styles.closeBtn}`}>Bulk Delete</button>
        </div>
      )}

      {/* Bulk Edit Modal */}
      {showBulkEdit && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h2>Bulk Edit</h2>
            <p>Only filled fields will be updated</p>
            <div className={styles.modalForm}>
              {['hallTicket', 'name', 'exam', 'block', 'room', 'date'].map(field => (
                <input key={field} placeholder={field}
                  onChange={e => setBulkEditValues(prev => ({ ...prev, [field]: e.target.value }))} />
              ))}
              <div className={styles.modalActions}>
                <button className={styles.button} onClick={handleBulkEdit}>Apply</button>
                <button className={`${styles.button} ${styles.closeBtn}`} onClick={() => setShowBulkEdit(false)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {message && <p className={styles.message}>{message}</p>}
    </div>
  );
};

export default AdminPage;
