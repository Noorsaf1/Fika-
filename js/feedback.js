document.addEventListener('DOMContentLoaded', () => {
    // Handle rating buttons
    const ratingGroups = document.querySelectorAll('[data-rating]');
    ratingGroups.forEach(group => {
        const buttons = group.querySelectorAll('.rating-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });
    });

    // Handle yes/no buttons
    const yesNoGroups = document.querySelectorAll('[data-yesno]');
    yesNoGroups.forEach(group => {
        const buttons = group.querySelectorAll('.yes-no-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });
    });

    // Handle form submission
    const form = document.getElementById('feedbackForm');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        alert('Tack för din feedback! Vi uppskattar att du tog dig tid att hjälpa oss förbättra Fika Upptäckt. ☕');
    });

    // Update progress bar (including checkboxes and buttons)
    const inputs = form.querySelectorAll('input, select, textarea');
    const ratingButtons = form.querySelectorAll('.rating-btn');
    const yesNoButtons = form.querySelectorAll('.yes-no-btn');
    const progressBar = document.getElementById('progress');
    
    const updateProgress = () => {
        const totalInputs = inputs.length;
        const totalRatingGroups = document.querySelectorAll('[data-rating]').length;
        const totalYesNoGroups = document.querySelectorAll('[data-yesno]').length;
        const total = totalInputs + totalRatingGroups + totalYesNoGroups;
        
        let filled = 0;
        
        // Count filled inputs
        filled += Array.from(inputs).filter(input => {
            if (input.type === 'checkbox') {
                return input.checked;
            }
            return input.value.trim() !== '';
        }).length;
        
        // Count selected rating groups
        filled += Array.from(document.querySelectorAll('[data-rating]')).filter(group => 
            group.querySelector('.rating-btn.selected')
        ).length;
        
        // Count selected yes/no groups
        filled += Array.from(document.querySelectorAll('[data-yesno]')).filter(group => 
            group.querySelector('.yes-no-btn.selected')
        ).length;
        
        const progress = (filled / total) * 100;
        progressBar.style.width = `${progress}%`;
    };

    // Add event listeners for all form elements
    inputs.forEach(input => {
        input.addEventListener('input', updateProgress);
        input.addEventListener('change', updateProgress);
    });
    
    ratingButtons.forEach(btn => {
        btn.addEventListener('click', updateProgress);
    });
    
    yesNoButtons.forEach(btn => {
        btn.addEventListener('click', updateProgress);
    });
});
