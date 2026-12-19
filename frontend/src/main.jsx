
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import './style.css';

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/';

function App() {

    const [token, setToken] = useState('');
    const [user, setUser] = useState(null);
    const [rows, setRows] = useState([]);
    const [purchases, setPurchases] = useState([]);
    const [assignments, setAssignments] = useState([]);

    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [busy, setBusy] = useState(false);
    const [editing, setEditing] = useState(null);

    const [search, setSearch] = useState('');
    const [purchaseSearch, setPurchaseSearch] = useState('');
    const [purchaseDate, setPurchaseDate] = useState('');
    const [assignmentSearch, setAssignmentSearch] = useState('');
    const [assignmentDate, setAssignmentDate] = useState('');
    const [selectedAsset, setSelectedAsset] = useState('');

    const isAdmin = user?.is_staff === true;

    // =========================
    // API CONNECTION
    // =========================

    async function api(path, body = null, method = null, access = token) {

        const response = await fetch(API + path + '/', {
            method: method || (body ? 'POST' : 'GET'),

            headers: {
                'Content-Type': 'application/json',
                ...(access
                    ? { Authorization: 'Bearer ' + access }
                    : {})
            },

            ...(body
                ? { body: JSON.stringify(body) }
                : {})
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {

            if (response.status === 401 && access) {
                logout();
                throw new Error(
                    'Session expired. Please login again.'
                );
            }

            throw new Error(
                data.error ||
                data.detail ||
                'Request failed: ' + response.status
            );
        }

        return data;
    }

    // =========================
    // LOAD DATA
    // =========================

    async function loadData(access = token) {

        const [assets, purchaseData, assignmentData] =
            await Promise.all([
                api('assets', null, 'GET', access),
                api('purchases', null, 'GET', access),
                api('assignments', null, 'GET', access)
            ]);

        setRows(assets);
        setPurchases(purchaseData);
        setAssignments(assignmentData);
    }

    // =========================
    // LOGIN
    // =========================

    async function login(e) {

        e.preventDefault();

        if (busy) return;

        setError('');
        setMessage('');
        setBusy(true);

        try {

            const formData = Object.fromEntries(
                new FormData(e.currentTarget)
            );

            const data = await api(
                'token', formData, 'POST', ''
            );

            const profile = await api(
                'me', null, 'GET', data.access
            );

            await loadData(data.access);

            setUser(profile);
            setToken(data.access);

        } catch (err) {

            logout();
            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // =========================
    // LOGOUT
    // =========================

    function logout() {

        setToken('');
        setUser(null);
        setRows([]);
        setPurchases([]);
        setAssignments([]);
        setError('');
        setMessage('');
        setEditing(null);
        setSearch('');
        setPurchaseSearch('');
        setPurchaseDate('');
        setAssignmentSearch('');
        setAssignmentDate('');
        setSelectedAsset('');
    }

    // =========================
    // ADMIN ACTION HANDLER
    // =========================

    async function runAction(action) {

        if (busy) return;

        if (!isAdmin) {
            setError('Admin required');
            return;
        }

        setBusy(true);
        setError('');
        setMessage('');

        try {

            await action();

        } catch (err) {

            setError(err.message);

        } finally {

            setBusy(false);
        }
    }

    // =========================
    // ADD AND EDIT ASSETS
    // =========================

    function saveAsset(e) {

        e.preventDefault();

        const form = e.currentTarget;

        const data = Object.fromEntries(
            new FormData(form)
        );

        runAction(async () => {

            if (editing) {

                await api(
                    'assets/' + editing.id,
                    data,
                    'PUT'
                );

                setEditing(null);

                await loadData();

                setMessage('Asset updated successfully');

            } else {

                await api('assets', data);

                form.reset();

                await loadData();

                setMessage('Asset added successfully');
            }
        });
    }

    // =========================
    // DELETE ASSET
    // =========================

    function removeAsset(id) {

        if (!isAdmin) return;

        if (!window.confirm(
            'Are you sure you want to delete this asset?'
        )) return;

        runAction(async () => {

            await api(
                'assets/' + id,
                null,
                'DELETE'
            );

            if (editing?.id === id) {
                setEditing(null);
            }

            if (selectedAsset === String(id)) {
                setSelectedAsset('');
            }

            await loadData();

            setMessage('Asset deleted successfully');
        });
    }

    // =========================
    // RECORD PURCHASE
    // =========================

    function recordPurchase(e) {

        e.preventDefault();

        const form = e.currentTarget;

        const data = Object.fromEntries(
            new FormData(form)
        );

        runAction(async () => {

            await api('purchases', data);

            form.reset();

            setEditing(null);

            await loadData();

            setMessage('Purchase recorded successfully');
        });
    }

    // =========================
    // RECORD ASSIGNMENT
    // =========================

    function recordAssignment(e) {

        e.preventDefault();

        const form = e.currentTarget;

        const data = Object.fromEntries(
            new FormData(form)
        );

        runAction(async () => {

            const asset = rows.find(
                a => String(a.id) === String(data.asset)
            );

            const quantity = Number(data.quantity);

            if (!asset) {
                throw new Error('Please select an asset');
            }

            if (!Number.isInteger(quantity) || quantity <= 0) {
                throw new Error('Enter a valid quantity');
            }

            if (quantity > asset.quantity) {
                throw new Error('Insufficient available stock');
            }

            await api('assignments', data);

            form.reset();

            setSelectedAsset('');
            setEditing(null);

            await loadData();

            setMessage('Office asset assigned successfully');
        });
    }

    // =========================
    // DASHBOARD CALCULATIONS
    // =========================

    const totalUnits = rows.reduce(
        (sum, a) => sum + Number(a.quantity), 0
    );

    const totalCategories = new Set(
        rows.map(a => a.category)
    ).size;

    const purchasedUnits = purchases.reduce(
        (sum, p) => sum + Number(p.quantity), 0
    );

    const assignedUnits = assignments.reduce(
        (sum, a) => sum + Number(a.quantity), 0
    );

    const availableAsset = rows.find(
        a => String(a.id) === selectedAsset
    );

    const stats = [

        {
            label: 'Asset Types',
            value: rows.length,
            description: 'Registered assets',
            color: 'blue'
        },

        {
            label: 'Available Units',
            value: totalUnits,
            description: 'Current available inventory',
            color: 'green'
        },

        {
            label: 'Categories',
            value: totalCategories,
            description: 'Asset categories',
            color: 'purple'
        },

        {
            label: 'Purchases',
            value: purchases.length,
            description: 'Purchase records',
            color: 'orange'
        },

        {
            label: 'Purchased Units',
            value: purchasedUnits,
            description: 'Total units purchased',
            color: 'teal'
        },

        {
            label: 'Assigned Units',
            value: assignedUnits,
            description: 'Total units issued',
            color: 'indigo'
        }
    ];

    // =========================
    // SEARCH AND FILTERS
    // =========================

    const filteredAssets = rows.filter(a =>
        `${a.name} ${a.category}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const filteredPurchases = purchases.filter(p =>
        `${p.asset__name} ${p.supplier}`
            .toLowerCase()
            .includes(purchaseSearch.toLowerCase())
        &&
        (!purchaseDate ||
            p.purchase_date === purchaseDate)
    );

    const filteredAssignments = assignments.filter(a =>
        `${a.asset__name} ${a.employee_name} ${a.department}`
            .toLowerCase()
            .includes(assignmentSearch.toLowerCase())
        &&
        (!assignmentDate ||
            a.assignment_date === assignmentDate)
    );

    // =========================
    // INVENTORY REPORT
    // =========================

    const categoryReport = Object.entries(

        rows.reduce((result, asset) => {

            result[asset.category] =
                (result[asset.category] || 0)
                + Number(asset.quantity);

            return result;

        }, Object.create(null))
    );

    // =========================
    // DOWNLOAD CSV
    // =========================

    function downloadReport() {

        const escapeCSV = value => {

            let text = String(value);

            if (/^[\s]*[=+\-@]/.test(text) ||
                /^[\t\r\n]/.test(text)) {

                text = "'" + text;
            }

            return '"' +
                text.replace(/"/g, '""') +
                '"';
        };

        const data = [
            ['Asset', 'Category', 'Available Quantity'],

            ...rows.map(a => [
                a.name,
                a.category,
                a.quantity
            ])
        ];

        const csv = data.map(row =>
            row.map(escapeCSV).join(',')
        ).join('\r\n');

        const blob = new Blob(
            ['\uFEFF', csv],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');

        link.href = url;
        link.download = 'Office_Inventory_Report.csv';

        document.body.appendChild(link);

        link.click();
        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );
    }

    function printReport() {
        window.print();
    }

    // =========================
    // WEBSITE INTERFACE
    // =========================

    return (

        <main>

            <header className="header">

                <div>

                    <h1>Office Asset Management</h1>

                    <p>
                        Inventory, Purchase, Assignment and Reports
                    </p>

                    {user && (

                        <p style={{
                            color: 'white',
                            fontWeight: 'bold',
                            marginTop: '8px'
                        }}>

                            Signed in as: {user.username}
                            {' | '}
                            {isAdmin
                                ? 'Admin'
                                : 'Viewer (Read Only)'}

                        </p>
                    )}

                </div>

                {token && (

                    <button
                        className="logout-btn"
                        onClick={logout}
                        disabled={busy}
                    >
                        Logout
                    </button>
                )}

            </header>

            {error && (

                <div className="alert error" role="alert">
                    {error}
                </div>
            )}

            {message && (

                <div className="alert success" role="status">
                    {message}
                </div>
            )}

            {!token ? (

                <div className="login-container">

                    <form
                        className="login-form"
                        onSubmit={login}
                    >

                        <div className="login-icon">
                            OM
                        </div>

                        <h2>Welcome Back</h2>

                        <p>
                            Sign in to manage office inventory
                        </p>

                        <div className="field">

                            <label htmlFor="username">
                                Username
                            </label>

                            <input
                                id="username"
                                name="username"
                                placeholder="Enter username"
                                autoComplete="username"
                                required
                            />

                        </div>

                        <div className="field">

                            <label htmlFor="password">
                                Password
                            </label>

                            <input
                                id="password"
                                name="password"
                                type="password"
                                placeholder="Enter password"
                                autoComplete="current-password"
                                required
                            />

                        </div>

                        <button disabled={busy}>

                            {busy
                                ? 'Signing in...'
                                : 'Login'}

                        </button>

                    </form>

                </div>

            ) : (

                <>

                    {/* VIEWER INFORMATION */}

                    {!isAdmin && (

                        <section className="panel">

                            <h2>Viewer Access</h2>

                            <p>
                                You can view inventory, purchase
                                history, assignment history and
                                download reports.
                                Only administrators can modify data.
                            </p>

                        </section>
                    )}

                    {/* DASHBOARD */}

                    <h2 className="section-title">
                        Dashboard Overview
                    </h2>

                    <section className="dashboard">

                        {stats.map(stat => (

                            <article
                                key={stat.label}
                                className={
                                    'stat-card ' + stat.color
                                }
                            >

                                <span>{stat.label}</span>

                                <strong>{stat.value}</strong>

                                <small>
                                    {stat.description}
                                </small>

                            </article>
                        ))}

                    </section>

                    {/* INVENTORY REPORT */}

                    <section className="panel report-panel">

                        <div className="panel-heading">

                            <h2>Inventory Report</h2>

                            <div className="report-actions">

                                <button onClick={downloadReport}>
                                    Download CSV
                                </button>

                                <button
                                    className="print-btn"
                                    onClick={printReport}
                                >
                                    Print Report
                                </button>

                            </div>

                        </div>

                        <p className="description">
                            Category-wise available office inventory
                        </p>

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Category</th>
                                        <th>Available Units</th>
                                        <th>Stock Distribution</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {categoryReport.length === 0 && (

                                        <tr>
                                            <td colSpan="3" className="empty">
                                                No inventory available
                                            </td>
                                        </tr>
                                    )}

                                    {categoryReport.map(
                                        ([category, quantity]) => {

                                            const percentage =
                                                totalUnits
                                                    ? quantity / totalUnits * 100
                                                    : 0;

                                            return (

                                                <tr key={category}>

                                                    <td>{category}</td>

                                                    <td>{quantity}</td>

                                                    <td>

                                                        <div className="report-track">

                                                            <div
                                                                className="report-bar"
                                                                style={{
                                                                    width: `${percentage}%`
                                                                }}
                                                            />

                                                        </div>

                                                        <small>
                                                            {percentage.toFixed(1)}%
                                                        </small>

                                                    </td>

                                                </tr>
                                            );
                                        }
                                    )}

                                </tbody>

                                <tfoot>

                                    <tr>
                                        <th>Total</th>
                                        <th>{totalUnits}</th>
                                        <th>
                                            {totalUnits ? '100%' : '0%'}
                                        </th>
                                    </tr>

                                </tfoot>

                            </table>

                        </div>

                    </section>

                    {/* ADMIN ADD AND EDIT ASSETS */}

                    {isAdmin && (

                        <form
                            className="panel"
                            key={editing ? editing.id : 'add'}
                            onSubmit={saveAsset}
                        >

                            <h2>
                                {editing
                                    ? 'Edit Office Asset'
                                    : 'Add Office Asset'}
                            </h2>

                            <div className="form-grid">

                                <div className="field">

                                    <label>Asset Name</label>

                                    <input
                                        name="name"
                                        placeholder="Enter asset name"
                                        defaultValue={editing?.name || ''}
                                        maxLength="100"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Category</label>

                                    <input
                                        name="category"
                                        placeholder="Enter category"
                                        defaultValue={editing?.category || ''}
                                        maxLength="100"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Quantity</label>

                                    <input
                                        name="quantity"
                                        type="number"
                                        min="0"
                                        step="1"
                                        placeholder="Enter quantity"
                                        defaultValue={editing?.quantity ?? ''}
                                        required
                                    />

                                </div>

                            </div>

                            <div className="form-actions">

                                <button disabled={busy}>

                                    {editing
                                        ? 'Update Asset'
                                        : 'Add Asset'}

                                </button>

                                {editing && (

                                    <button
                                        type="button"
                                        className="secondary-btn"
                                        onClick={() => setEditing(null)}
                                        disabled={busy}
                                    >
                                        Cancel
                                    </button>
                                )}

                            </div>

                        </form>
                    )}

                    {/* ASSET INVENTORY */}

                    <section className="panel">

                        <div className="panel-heading">

                            <h2>Asset Inventory</h2>

                            <input
                                className="search-input"
                                placeholder="Search assets or categories"
                                value={search}
                                onChange={e =>
                                    setSearch(e.target.value)
                                }
                            />

                        </div>

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Asset</th>
                                        <th>Category</th>
                                        <th>Available Quantity</th>
                                        <th>Actions</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {filteredAssets.length === 0 && (

                                        <tr>
                                            <td colSpan="4" className="empty">
                                                No matching assets found
                                            </td>
                                        </tr>
                                    )}

                                    {filteredAssets.map(a => (

                                        <tr key={a.id}>

                                            <td>{a.name}</td>

                                            <td>

                                                <span className="category">
                                                    {a.category}
                                                </span>

                                            </td>

                                            <td>{a.quantity}</td>

                                            <td>

                                                {isAdmin ? (

                                                    <div className="actions">

                                                        <button
                                                            className="edit-btn"
                                                            onClick={() => setEditing(a)}
                                                            disabled={busy}
                                                        >
                                                            Edit
                                                        </button>

                                                        <button
                                                            className="delete-btn"
                                                            onClick={() => removeAsset(a.id)}
                                                            disabled={busy}
                                                        >
                                                            Delete
                                                        </button>

                                                    </div>

                                                ) : (

                                                    <span>Read Only</span>
                                                )}

                                            </td>

                                        </tr>
                                    ))}

                                </tbody>

                            </table>

                        </div>

                        <p className="record-count">

                            Showing {filteredAssets.length} of {rows.length} assets

                        </p>

                    </section>

                    {/* ADMIN PURCHASE MANAGEMENT */}

                    {isAdmin && (

                        <form
                            className="panel"
                            onSubmit={recordPurchase}
                        >

                            <h2>Purchase Management</h2>

                            <p className="description">
                                Record purchases and automatically update inventory.
                            </p>

                            <div className="form-grid purchase-grid">

                                <div className="field">

                                    <label>Select Asset</label>

                                    <select
                                        name="asset"
                                        defaultValue=""
                                        required
                                    >

                                        <option value="">
                                            Select Asset
                                        </option>

                                        {rows.map(a => (

                                            <option
                                                key={a.id}
                                                value={a.id}
                                            >
                                                {a.name}
                                            </option>
                                        ))}

                                    </select>

                                </div>

                                <div className="field">

                                    <label>Purchase Quantity</label>

                                    <input
                                        name="quantity"
                                        type="number"
                                        min="1"
                                        step="1"
                                        placeholder="Enter quantity"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Supplier Name</label>

                                    <input
                                        name="supplier"
                                        maxLength="150"
                                        placeholder="Enter supplier name"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Purchase Date</label>

                                    <input
                                        name="purchase_date"
                                        type="date"
                                        required
                                    />

                                </div>

                            </div>

                            <div className="form-actions">

                                <button
                                    disabled={busy || rows.length === 0}
                                >
                                    Record Purchase
                                </button>

                            </div>

                        </form>
                    )}

                    {/* PURCHASE HISTORY */}

                    <section className="panel">

                        <h2>Purchase History</h2>

                        <div className="purchase-filters">

                            <div className="field">

                                <label>Search Purchase</label>

                                <input
                                    placeholder="Search asset or supplier"
                                    value={purchaseSearch}
                                    onChange={e =>
                                        setPurchaseSearch(e.target.value)
                                    }
                                />

                            </div>

                            <div className="field">

                                <label>Filter by Date</label>

                                <input
                                    type="date"
                                    value={purchaseDate}
                                    onChange={e =>
                                        setPurchaseDate(e.target.value)
                                    }
                                />

                            </div>

                            <button
                                className="secondary-btn"
                                onClick={() => {
                                    setPurchaseSearch('');
                                    setPurchaseDate('');
                                }}
                            >
                                Clear Filters
                            </button>

                        </div>

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Asset</th>
                                        <th>Quantity</th>
                                        <th>Supplier</th>
                                        <th>Purchase Date</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {filteredPurchases.length === 0 && (

                                        <tr>
                                            <td colSpan="4" className="empty">
                                                No matching purchase records
                                            </td>
                                        </tr>
                                    )}

                                    {filteredPurchases.map(p => (

                                        <tr key={p.id}>

                                            <td>{p.asset__name}</td>

                                            <td>

                                                <span className="quantity-badge">
                                                    +{p.quantity}
                                                </span>

                                            </td>

                                            <td>{p.supplier}</td>

                                            <td>{p.purchase_date}</td>

                                        </tr>
                                    ))}

                                </tbody>

                            </table>

                        </div>

                        <p className="record-count">

                            Showing {filteredPurchases.length} of {purchases.length} purchase records

                        </p>

                    </section>

                    {/* ADMIN OFFICE ASSET ASSIGNMENT */}

                    {isAdmin && (

                        <form
                            className="panel assignment-panel"
                            onSubmit={recordAssignment}
                        >

                            <h2>Office Asset Assignment</h2>

                            <p className="description">
                                Issue office equipment to employees and update available stock.
                            </p>

                            <div className="assignment-grid">

                                <div className="field">

                                    <label>Select Asset</label>

                                    <select
                                        name="asset"
                                        value={selectedAsset}
                                        onChange={e =>
                                            setSelectedAsset(e.target.value)
                                        }
                                        required
                                    >

                                        <option value="">
                                            Select Asset
                                        </option>

                                        {rows.map(a => (

                                            <option
                                                key={a.id}
                                                value={a.id}
                                                disabled={a.quantity === 0}
                                            >
                                                {a.name} ({a.quantity} available)
                                            </option>
                                        ))}

                                    </select>

                                    {availableAsset && (

                                        <small className="stock-info">

                                            Available stock: {availableAsset.quantity}

                                        </small>
                                    )}

                                </div>

                                <div className="field">

                                    <label>Employee Name</label>

                                    <input
                                        name="employee_name"
                                        maxLength="150"
                                        placeholder="Enter employee name"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Department</label>

                                    <input
                                        name="department"
                                        maxLength="100"
                                        placeholder="Enter department"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Assignment Quantity</label>

                                    <input
                                        name="quantity"
                                        type="number"
                                        min="1"
                                        max={availableAsset?.quantity}
                                        step="1"
                                        placeholder="Enter quantity"
                                        required
                                    />

                                </div>

                                <div className="field">

                                    <label>Assignment Date</label>

                                    <input
                                        name="assignment_date"
                                        type="date"
                                        required
                                    />

                                </div>

                            </div>

                            <div className="form-actions">

                                <button
                                    className="assignment-btn"
                                    disabled={
                                        busy ||
                                        !rows.some(a => a.quantity > 0)
                                    }
                                >
                                    Assign Asset
                                </button>

                            </div>

                        </form>
                    )}

                    {/* ASSIGNMENT HISTORY */}

                    <section className="panel assignment-history">

                        <h2>Assignment History</h2>

                        <div className="assignment-filters">

                            <div className="field">

                                <label>Search Assignment</label>

                                <input
                                    placeholder="Search asset, employee or department"
                                    value={assignmentSearch}
                                    onChange={e =>
                                        setAssignmentSearch(e.target.value)
                                    }
                                />

                            </div>

                            <div className="field">

                                <label>Filter by Date</label>

                                <input
                                    type="date"
                                    value={assignmentDate}
                                    onChange={e =>
                                        setAssignmentDate(e.target.value)
                                    }
                                />

                            </div>

                            <button
                                className="secondary-btn"
                                onClick={() => {
                                    setAssignmentSearch('');
                                    setAssignmentDate('');
                                }}
                            >
                                Clear Filters
                            </button>

                        </div>

                        <div className="table-wrapper">

                            <table>

                                <thead>

                                    <tr>
                                        <th>Asset</th>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Quantity</th>
                                        <th>Assignment Date</th>
                                    </tr>

                                </thead>

                                <tbody>

                                    {filteredAssignments.length === 0 && (

                                        <tr>
                                            <td colSpan="5" className="empty">
                                                No matching assignment records
                                            </td>
                                        </tr>
                                    )}

                                    {filteredAssignments.map(a => (

                                        <tr key={a.id}>

                                            <td>{a.asset__name}</td>

                                            <td>{a.employee_name}</td>

                                            <td>{a.department}</td>

                                            <td>

                                                <span className="assigned-badge">
                                                    {a.quantity}
                                                </span>

                                            </td>

                                            <td>{a.assignment_date}</td>

                                        </tr>
                                    ))}

                                </tbody>

                            </table>

                        </div>

                        <p className="record-count">

                            Showing {filteredAssignments.length} of {assignments.length} assignment records

                        </p>

                    </section>

                </>
            )}

            <footer>

                Office Asset Management System | Inventory Dashboard

            </footer>

        </main>
    );
}

createRoot(
    document.getElementById('root')
).render(<App />);

