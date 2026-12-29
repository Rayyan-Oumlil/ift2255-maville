import { test, expect } from '@playwright/test';
import { apply, card, enterAs, report, reveal, testPlace } from './helpers';

test('a report goes from the resident to finished works', async ({ page }) => {
  const place = testPlace();
  await report(page, place);
  await apply(page, place);

  await page.goto('/prestataires/candidatures');
  await expect(card(page, place)).toContainText('En attente');

  await enterAs(page, 'agent de la Ville');
  await page.goto('/stpm');
  const problem = await reveal(page, place);
  await problem.getByRole('combobox').selectOption('ELEVEE');
  await expect(page.getByText('Priorité modifiée')).toBeVisible();
  await page.reload();
  await expect((await reveal(page, place)).getByRole('combobox')).toHaveValue('ELEVEE');

  await page.goto('/stpm/candidatures');
  await card(page, place).getByRole('button', { name: 'Accepter' }).click();
  await expect(page.getByText('Candidature acceptée, projet créé')).toBeVisible();
  await expect(card(page, place)).toContainText('Approuvée');

  await enterAs(page, 'prestataire');
  await page.goto('/prestataires/projets');
  const project = card(page, place);
  for (const [button, state] of [['Démarrer', 'En cours'], ['Suspendre', 'Suspendu'], ['Reprendre', 'En cours']]) {
    await project.getByRole('button', { name: button }).click();
    await expect(project).toContainText(state);
  }
  await project.getByRole('button', { name: 'Terminer' }).click();
  await project.getByRole('button', { name: 'Confirmer' }).click();
  await expect(project).toContainText('Terminé le');
  await expect(project.getByRole('button')).toHaveCount(0);

  await enterAs(page, 'résident');
  await expect(card(page, place).getByRole('list')).toHaveAttribute('aria-label', /Terminé/);
  await page.goto('/notifications');
  const notes = page.getByRole('listitem').filter({ hasText: place });
  await expect(notes.first()).toBeVisible();
  const before = await notes.count();
  await notes.first().getByRole('button', { name: 'Marquer comme lue' }).click();
  await expect(notes.first().getByRole('button', { name: 'Marquer comme lue' })).toHaveCount(0);
  await notes.first().getByRole('button', { name: 'Supprimer' }).click();
  await expect(notes).toHaveCount(before - 1);
});

test('the city can refuse, and the contractor can apply again then withdraw', async ({ page }) => {
  const place = testPlace();
  await report(page, place);
  await apply(page, place);

  await enterAs(page, 'agent de la Ville');
  await card(page, place).getByRole('button', { name: 'Refuser' }).click();
  await card(page, place).getByRole('button', { name: 'Annuler' }).click();
  await expect(card(page, place).getByRole('button', { name: 'Accepter' })).toBeVisible();
  await card(page, place).getByRole('button', { name: 'Refuser' }).click();
  await card(page, place).getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByText('Candidature refusée')).toBeVisible();

  await apply(page, place);
  await page.goto('/prestataires/candidatures');
  const waiting = card(page, place).filter({ hasText: 'En attente' });
  await waiting.getByRole('button', { name: 'Retirer' }).click();
  await waiting.getByRole('button', { name: 'Confirmer' }).click();
  await expect(card(page, place).filter({ hasText: 'Annulée' })).toBeVisible();
  await expect(card(page, place).filter({ hasText: 'Rejetée' })).toBeVisible();

  await page.goto('/prestataires');
  await expect((await reveal(page, place)).getByRole('button', { name: 'Postuler' })).toBeVisible();
});
