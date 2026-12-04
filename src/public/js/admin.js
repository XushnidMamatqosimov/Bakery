const feedback = document.querySelector('#admin-feedback');

document.querySelectorAll('form[data-endpoint]').forEach(form => {
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        feedback.textContent = '';
        try {
            const response = await fetch(form.dataset.endpoint, {
                method: 'POST',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
                body: JSON.stringify(Object.fromEntries(new FormData(form))),
            });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.message);
            if (form.hasAttribute('data-reload')) location.reload();
            else feedback.textContent = 'Changes saved.';
        } catch (error) {
            feedback.textContent = error.message || 'Could not save changes.';
        } finally {
            button.disabled = false;
        }
    });
});
