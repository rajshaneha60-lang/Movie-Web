// OMDb API Configuration
const API_KEY = 'a949bc50';
const API_URL = 'https://www.omdbapi.com/';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const moviesGrid = document.getElementById('moviesGrid');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const infoMessage = document.getElementById('infoMessage');
const resultsCount = document.getElementById('resultsCount');
const movieModal = document.getElementById('movieModal');
const movieDetails = document.getElementById('movieDetails');
const closeBtn = document.querySelector('.close-btn');

// Filter Elements
const sortBySelect = document.getElementById('sortBy');
const filterYearInput = document.getElementById('filterYear');
const filterRatingInput = document.getElementById('filterRating');
const clearFiltersBtn = document.getElementById('clearFilters');

// State
let allMovies = [];
let displayedMovies = [];

// Event Listeners
searchBtn.addEventListener('click', handleSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

sortBySelect.addEventListener('change', applyFiltersAndSort);
filterYearInput.addEventListener('input', applyFiltersAndSort);
filterRatingInput.addEventListener('input', applyFiltersAndSort);
clearFiltersBtn.addEventListener('click', clearFilters);

closeBtn.addEventListener('click', closeModal);
window.addEventListener('click', (e) => {
    if (e.target === movieModal) {
        closeModal();
    }
});

// Search Handler
async function handleSearch() {
    const searchTerm = searchInput.value.trim();

    if (!searchTerm) {
        showError('Please enter a movie title to search.');
        return;
    }

    clearMessages();
    allMovies = [];
    displayedMovies = [];
    moviesGrid.innerHTML = '';
    resultsCount.classList.add('hidden');
    loading.classList.remove('hidden');

    try {
        const searchResults = await searchMovies(searchTerm);

        if (searchResults && searchResults.length > 0) {
            const detailedMovies = await fetchMoviesDetails(searchResults);
            allMovies = detailedMovies;
            applyFiltersAndSort();
        } else if (searchResults !== null) {
            showInfo('No movies found. Try a different search term.');
        }
    } catch (error) {
        showError('Error fetching movies. Please try again.');
        console.error('Search error:', error);
    } finally {
        loading.classList.add('hidden');
    }
}

// Search movies by title
async function searchMovies(searchTerm) {
    try {
        const response = await fetch(`${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(searchTerm)}`);
        const data = await response.json();

        if (data.Response === 'True') {
            return data.Search;
        } else if (data.Error === 'Movie not found!') {
            return [];
        } else {
            showError(data.Error || 'An error occurred while searching.');
            return null;
        }
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Fetch detailed information for multiple movies
async function fetchMoviesDetails(movies) {
    const promises = movies.map(movie => fetchMovieDetails(movie.imdbID));
    const results = await Promise.all(promises);
    return results.filter(movie => movie !== null);
}

// Fetch detailed information for a single movie
async function fetchMovieDetails(imdbID) {
    try {
        const response = await fetch(`${API_URL}?apikey=${API_KEY}&i=${imdbID}&plot=full`);
        const data = await response.json();

        if (data.Response === 'True') {
            return {
                imdbID: data.imdbID,
                title: data.Title,
                year: data.Year,
                rated: data.Rated,
                released: data.Released,
                runtime: data.Runtime,
                genre: data.Genre,
                director: data.Director,
                writer: data.Writer,
                actors: data.Actors,
                plot: data.Plot,
                language: data.Language,
                country: data.Country,
                awards: data.Awards,
                poster: data.Poster !== 'N/A' ? data.Poster : null,
                ratings: data.Ratings,
                imdbRating: data.imdbRating !== 'N/A' ? parseFloat(data.imdbRating) : null,
                imdbVotes: data.imdbVotes,
                type: data.Type,
                boxOffice: data.BoxOffice
            };
        }
        return null;
    } catch (error) {
        console.error('Error fetching movie details:', error);
        return null;
    }
}

// Apply filters and sorting
function applyFiltersAndSort() {
    let filteredMovies = [...allMovies];

    // Apply year filter
    const yearFilter = filterYearInput.value.trim();
    if (yearFilter) {
        filteredMovies = filteredMovies.filter(movie => {
            const movieYear = parseInt(movie.year);
            return movieYear === parseInt(yearFilter);
        });
    }

    // Apply rating filter
    const ratingFilter = filterRatingInput.value.trim();
    if (ratingFilter) {
        const minRating = parseFloat(ratingFilter);
        filteredMovies = filteredMovies.filter(movie => {
            return movie.imdbRating && movie.imdbRating >= minRating;
        });
    }

    // Apply sorting
    const sortBy = sortBySelect.value;
    if (sortBy) {
        filteredMovies = sortMovies(filteredMovies, sortBy);
    }

    displayedMovies = filteredMovies;
    displayMovies(displayedMovies);
}

// Sort movies based on selected criteria
function sortMovies(movies, criteria) {
    const sorted = [...movies];

    switch (criteria) {
        case 'year-desc':
            return sorted.sort((a, b) => parseInt(b.year) - parseInt(a.year));
        case 'year-asc':
            return sorted.sort((a, b) => parseInt(a.year) - parseInt(b.year));
        case 'rating-desc':
            return sorted.sort((a, b) => (b.imdbRating || 0) - (a.imdbRating || 0));
        case 'rating-asc':
            return sorted.sort((a, b) => (a.imdbRating || 0) - (b.imdbRating || 0));
        case 'title-asc':
            return sorted.sort((a, b) => a.title.localeCompare(b.title));
        case 'title-desc':
            return sorted.sort((a, b) => b.title.localeCompare(a.title));
        default:
            return sorted;
    }
}

// Display movies in grid
function displayMovies(movies) {
    moviesGrid.innerHTML = '';

    if (movies.length === 0) {
        showInfo('No movies match your filters. Try adjusting your criteria.');
        resultsCount.classList.add('hidden');
        return;
    }

    // Update results count
    resultsCount.textContent = `Showing ${movies.length} movie${movies.length !== 1 ? 's' : ''}`;
    resultsCount.classList.remove('hidden');

    movies.forEach(movie => {
        const movieCard = createMovieCard(movie);
        moviesGrid.appendChild(movieCard);
    });
}

// Create movie card element
function createMovieCard(movie) {
    const card = document.createElement('div');
    card.className = 'movie-card';
    card.addEventListener('click', () => showMovieDetails(movie));

    const posterHtml = movie.poster
        ? `<img src="${movie.poster}" alt="${movie.title}" class="movie-poster">`
        : `<i class="fas fa-film no-poster"></i>`;

    const ratingHtml = movie.imdbRating
        ? `<div class="movie-rating">
               <i class="fas fa-star"></i>
               <span>${movie.imdbRating}</span>
           </div>`
        : '';

    card.innerHTML = `
        <div class="movie-poster-container">
            ${posterHtml}
        </div>
        <div class="movie-info">
            <h3 class="movie-title">${movie.title}</h3>
            <div class="movie-meta">
                <span class="movie-year">${movie.year}</span>
                ${ratingHtml}
            </div>
            <div class="movie-genre">${movie.genre || 'N/A'}</div>
            <p class="movie-plot">${movie.plot || 'No plot available.'}</p>
        </div>
    `;

    return card;
}

// Show detailed movie information in modal
function showMovieDetails(movie) {
    const posterHtml = movie.poster
        ? `<img src="${movie.poster}" alt="${movie.title}" class="movie-detail-poster">`
        : `<div style="width: 300px; height: 450px; background: #1f1f1f; display: flex; align-items: center; justify-content: center; border-radius: 8px;">
               <i class="fas fa-film" style="font-size: 5rem; color: #555;"></i>
           </div>`;

    const ratingsHtml = movie.ratings && movie.ratings.length > 0
        ? movie.ratings.map(rating => `
            <div class="meta-item">
                <strong>${rating.Source}:</strong> ${rating.Value}
            </div>
          `).join('')
        : '';

    movieDetails.innerHTML = `
        <div class="movie-detail">
            ${posterHtml}
            <div class="movie-detail-info">
                <h2>${movie.title} (${movie.year})</h2>
                
                <div class="movie-detail-meta">
                    ${movie.imdbRating ? `
                        <div class="meta-item">
                            <i class="fas fa-star"></i>
                            <strong>${movie.imdbRating}/10</strong>
                        </div>
                    ` : ''}
                    ${movie.rated && movie.rated !== 'N/A' ? `
                        <div class="meta-item">
                            <i class="fas fa-certificate"></i>
                            ${movie.rated}
                        </div>
                    ` : ''}
                    ${movie.runtime && movie.runtime !== 'N/A' ? `
                        <div class="meta-item">
                            <i class="fas fa-clock"></i>
                            ${movie.runtime}
                        </div>
                    ` : ''}
                </div>

                ${ratingsHtml ? `
                    <div class="movie-detail-section">
                        <h3>Ratings</h3>
                        <div class="movie-detail-meta">
                            ${ratingsHtml}
                        </div>
                    </div>
                ` : ''}

                <div class="movie-detail-section">
                    <h3>Genre</h3>
                    <p>${movie.genre || 'N/A'}</p>
                </div>

                <div class="movie-detail-section">
                    <h3>Plot</h3>
                    <p>${movie.plot || 'No plot available.'}</p>
                </div>

                ${movie.director && movie.director !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Director</h3>
                        <p>${movie.director}</p>
                    </div>
                ` : ''}

                ${movie.actors && movie.actors !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Cast</h3>
                        <p>${movie.actors}</p>
                    </div>
                ` : ''}

                ${movie.awards && movie.awards !== 'N/A' && movie.awards !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Awards</h3>
                        <p>${movie.awards}</p>
                    </div>
                ` : ''}

                ${movie.boxOffice && movie.boxOffice !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Box Office</h3>
                        <p>${movie.boxOffice}</p>
                    </div>
                ` : ''}

                ${movie.released && movie.released !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Release Date</h3>
                        <p>${movie.released}</p>
                    </div>
                ` : ''}

                ${movie.language && movie.language !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Language</h3>
                        <p>${movie.language}</p>
                    </div>
                ` : ''}

                ${movie.country && movie.country !== 'N/A' ? `
                    <div class="movie-detail-section">
                        <h3>Country</h3>
                        <p>${movie.country}</p>
                    </div>
                ` : ''}
            </div>
        </div>
    `;

    movieModal.classList.remove('hidden');
}

// Close modal
function closeModal() {
    movieModal.classList.add('hidden');
}

// Clear all filters
function clearFilters() {
    sortBySelect.value = '';
    filterYearInput.value = '';
    filterRatingInput.value = '';
    
    if (allMovies.length > 0) {
        applyFiltersAndSort();
    }
}

// Show error message
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    infoMessage.classList.add('hidden');
}

// Show info message
function showInfo(message) {
    infoMessage.textContent = message;
    infoMessage.classList.remove('hidden');
    errorMessage.classList.add('hidden');
}

// Clear all messages
function clearMessages() {
    errorMessage.classList.add('hidden');
    infoMessage.classList.add('hidden');
}
