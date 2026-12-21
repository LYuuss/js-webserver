import './style.css';
import { renderGraph } from '@e12110037/js-npmpackage/graph';

const search = document.querySelector('#search');

const cards = document.querySelectorAll('.character-card');

search?.addEventListener('input', () => {
    const query = search.value.toLowerCase().trim();

    for (const card of cards) {
        const name = card.dataset.name.toLowerCase();

        card.hidden = !name.includes(query);
    }
});

const nature = document.querySelector('[name="is_deity"]');

const stats = document.querySelectorAll(
    'input[type="number"]'
);

nature?.addEventListener('change', () => {
    const max = nature.value === 'true' ? 100 : 60;

    for (const stat of stats) {
        stat.max = max;
    }
});

const deleteForms = document.querySelectorAll(
    'form:has(input[name="_method"][value="DELETE"])'
);

for (const form of deleteForms) {
    form.addEventListener('submit', event => {
        if (!confirm('Supprimer ce personnage ?')) {
            event.preventDefault();
        }
    });
}

const graphContainer = document.querySelector('#character-graph');

if (graphContainer) {
    const characters = JSON.parse(
        graphContainer.dataset.characters
    );

    renderGraph(graphContainer, characters, 1200, 850);
}