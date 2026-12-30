import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw, PlusCircle } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ProjectCard from '../components/ProjectCard';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Pagination from '../components/Pagination';
import { PROJECT_CATEGORIES } from '../utils/constants';
import { getApiError } from '../utils/formatters';

export default function ProjectListingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated, user } = useAuth();

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'All',
    skills: searchParams.get('skills') || '',
    minBudget: searchParams.get('minBudget') || '',
    maxBudget: searchParams.get('maxBudget') || '',
    status: searchParams.get('status') || 'Open',
    sort: searchParams.get('sort') || 'newest',
  });
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchProjects = useCallback(async (activeFilters, activePage) => {
    setLoading(true);
    setError('');
    try {
      const params = { page: activePage, limit: 9, sort: activeFilters.sort, status: activeFilters.status };
      if (activeFilters.search.trim()) params.search = activeFilters.search.trim();
      if (activeFilters.category && activeFilters.category !== 'All') params.category = activeFilters.category;
      if (activeFilters.skills.trim()) params.skills = activeFilters.skills.trim();
      if (activeFilters.minBudget !== '') params.minBudget = activeFilters.minBudget;
      if (activeFilters.maxBudget !== '') params.maxBudget = activeFilters.maxBudget;

      const res = await api.get('/projects', { params });
      setProjects(res.data.data.projects || []);
      setPagination(res.data.data.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (err) {
      setError(getApiError(err, 'Unable to load projects.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProjects(filters, page);
    // Sync key filters to URL query string
    const nextParams = {};
    if (filters.search.trim()) nextParams.search = filters.search.trim();
    if (filters.category !== 'All') nextParams.category = filters.category;
    if (filters.skills.trim()) nextParams.skills = filters.skills.trim();
    if (filters.minBudget !== '') nextParams.minBudget = filters.minBudget;
    if (filters.maxBudget !== '') nextParams.maxBudget = filters.maxBudget;
    if (filters.status !== 'Open') nextParams.status = filters.status;
    if (filters.sort !== 'newest') nextParams.sort = filters.sort;
    if (page > 1) nextParams.page = String(page);
    setSearchParams(nextParams, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleApply = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProjects(filters, 1);
  };

  const handleReset = () => {
    const clean = {
      search: '',
      category: 'All',
      skills: '',
      minBudget: '',
      maxBudget: '',
      status: 'Open',
      sort: 'newest',
    };
    setFilters(clean);
    setPage(1);
    fetchProjects(clean, 1);
  };

  return (
    <div className="container page-section">
      <div className="page-header">
        <div>
          <h1 className="page-title">Browse Projects</h1>
          <p className="page-subtitle">
            Discover active client briefs and filter by skill, category, and budget.
          </p>
        </div>
        {isAuthenticated && user.role === 'client' && (
          <Link to="/projects/new" className="btn btn-primary">
            <PlusCircle size={17} /> Post New Project
          </Link>
        )}
      </div>

      {/* Filter Bar */}
      <form className="card filter-card" onSubmit={handleApply}>
        <div className="row mb-3" style={{ gap: 8 }}>
          <SlidersHorizontal size={16} color="#0f766e" />
          <span className="fw-700 text-sm">Search &amp; Filter Projects</span>
        </div>

        <div className="filter-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="filter-search">Title or Keyword</label>
            <div className="input-with-icon">
              <Search size={15} className="input-icon" />
              <input
                id="filter-search"
                className="input"
                placeholder="e.g. SaaS dashboard, REST API..."
                value={filters.search}
                onChange={(e) => setFilters((p) => ({ ...p, search: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              className="select"
              value={filters.category}
              onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
            >
              <option value="All">All Categories</option>
              {PROJECT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-skills">Skills</label>
            <input
              id="filter-skills"
              className="input"
              placeholder="React, Node.js"
              value={filters.skills}
              onChange={(e) => setFilters((p) => ({ ...p, skills: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-min">Min ($)</label>
            <input
              id="filter-min"
              type="number"
              min="0"
              className="input"
              placeholder="0"
              value={filters.minBudget}
              onChange={(e) => setFilters((p) => ({ ...p, minBudget: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="filter-max">Max ($)</label>
            <input
              id="filter-max"
              type="number"
              min="0"
              className="input"
              placeholder="10000"
              value={filters.maxBudget}
              onChange={(e) => setFilters((p) => ({ ...p, maxBudget: e.target.value }))}
            />
          </div>

          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            <button type="submit" className="btn btn-primary">Apply</button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
              title="Reset filters"
              aria-label="Reset filters"
            >
              <RotateCcw size={15} />
            </button>
          </div>
        </div>

        <div className="row-between mt-3" style={{ paddingTop: 14, borderTop: '1px solid var(--color-border)' }}>
          <div className="text-sm text-secondary">
            Showing <strong>{projects.length}</strong> of <strong>{pagination.total}</strong> projects
          </div>
          <div className="row" style={{ gap: 10 }}>
            <label className="text-xs fw-600 text-muted" htmlFor="filter-status">Status:</label>
            <select
              id="filter-status"
              className="select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
              value={filters.status}
              onChange={(e) => {
                const next = { ...filters, status: e.target.value };
                setFilters(next);
                setPage(1);
                fetchProjects(next, 1);
              }}
            >
              <option value="Open">Open Only</option>
              <option value="All">All Statuses</option>
              <option value="Assigned">Assigned</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>

            <label className="text-xs fw-600 text-muted" htmlFor="filter-sort">Sort:</label>
            <select
              id="filter-sort"
              className="select"
              style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
              value={filters.sort}
              onChange={(e) => {
                const next = { ...filters, sort: e.target.value };
                setFilters(next);
                setPage(1);
                fetchProjects(next, 1);
              }}
            >
              <option value="newest">Newest First</option>
              <option value="budget_high">Highest Budget</option>
              <option value="budget_low">Lowest Budget</option>
              <option value="deadline">Soonest Deadline</option>
            </select>
          </div>
        </div>
      </form>

      {error && <div className="alert alert-error mb-3">{error}</div>}

      {loading ? (
        <LoadingSpinner label="Searching marketplace projects..." />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching projects found"
          description="Try broadening your keywords, adjusting the budget range, or clearing some skill filters."
          action={
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              Clear all filters
            </button>
          }
        />
      ) : (
        <>
          <div className="projects-grid">
            {projects.map((project) => (
              <ProjectCard key={project._id} project={project} />
            ))}
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
