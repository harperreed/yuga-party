// ABOUTME: Register offline support from each Vogon entry page.
// ABOUTME: Keep the site usable if the browser cannot install the worker.

navigator.serviceWorker?.register(new URL('./sw.js', import.meta.url)).catch(error => {
    console.warn('Vogon offline setup failed:', error);
});
