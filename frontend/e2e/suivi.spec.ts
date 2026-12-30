import { test, expect } from '@playwright/test';
import { apply, card, end, enterAs, finishWorks, openMine, report, testPlace } from './helpers';

/** Une vraie image, dessinée par le navigateur. */
const picture = (page: import('@playwright/test').Page, width: number) =>
  page.evaluate((side) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: side, height: side / 2 });
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#c98500';
    pen.fillRect(0, 0, side, side / 2);
    return canvas.toDataURL('image/jpeg').split(',')[1];
  }, width).then((data) => ({ name: 'trou.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(data, 'base64') }));

test('a report carries its photos and its point on the map', async ({ page }) => {
  const place = testPlace();
  await report(page, place, async () => {
    await page.getByLabel(/^Photos/).setInputFiles(await picture(page, 3000));
    const map = page.getByRole('application');
    await map.scrollIntoViewIfNeeded();
    await map.click({ position: { x: 100, y: 100 } });
    await expect(page.getByText('Point placé.')).toBeVisible();
  });
  const photo = page.getByRole('img', { name: /^Photo 1/ });
  await expect(photo).toBeVisible();
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1600);
  await expect(page.getByRole('application')).toBeVisible();

  await page.getByLabel('Ajouter une photo').setInputFiles(await picture(page, 40));
  await expect(page.getByRole('img', { name: /^Photo 2/ })).toBeVisible();
  await page.getByRole('button', { name: 'Retirer' }).first().click();
  await page.getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByRole('img', { name: /^Photo 2/ })).toHaveCount(0);
  await page.getByLabel('Ajouter une photo').setInputFiles({ name: 'faux.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('pas une image') });
  await expect(page.getByText(/n'est pas une photo lisible/)).toBeVisible();

  await enterAs(page, 'prestataire');
  await page.getByLabel('Chercher une adresse ou un mot').fill(place.split(',')[0]);
  await expect(page.getByRole('article')).toHaveCount(1);
  await card(page, place).getByRole('link', { name: place }).click();
  await expect(page.getByRole('img', { name: /^Photo 1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Retirer|Ajouter/ })).toHaveCount(0);

  await enterAs(page, 'résident');
  await page.goto('/residents');
  await page.getByLabel(/Chercher une rue/).fill(place.split(',')[0]);
  await expect(page.getByText('1 point sur la carte')).toBeVisible();
  await page.getByRole('application').click();
  await expect(card(page, place)).toContainText('Signalement en attente');
});

test('a bad repair is reopened, then a good one is rated', async ({ page }) => {
  const place = testPlace();
  await report(page, place);
  await finishWorks(page, place);

  await openMine(page, place);
  await page.getByRole('button', { name: 'Non, pas encore' }).click();
  await page.getByLabel('Ce qui ne va pas').fill('Le trou est déjà revenu');
  await page.getByRole('button', { name: 'Rouvrir le signalement' }).click();
  await expect(page.getByText('Signalement rouvert : Le trou est déjà revenu')).toBeVisible();
  await expect(page.getByText('Le problème est-il réglé ?')).toHaveCount(0);

  await enterAs(page, 'prestataire');
  await page.goto('/notifications');
  await expect(page.getByRole('listitem').filter({ hasText: place }).filter({ hasText: 'rouvert' })).toBeVisible();
  await page.goto('/prestataires/projets');
  await end(page, place);

  await openMine(page, place);
  await page.getByRole('button', { name: "Oui, c'est réparé" }).click();
  await page.getByText('★').or(page.getByText('☆')).nth(3).click();
  await page.getByLabel(/Un commentaire/).fill('Bien mieux');
  await page.getByRole('button', { name: 'Envoyer mon avis' }).click();
  await expect(page.getByText('4 sur 5').first()).toBeVisible();
  await expect(page.getByText('Le problème est-il réglé ?')).toHaveCount(0);

  const other = testPlace();
  await report(page, other);
  await apply(page, other);
  await enterAs(page, 'agent de la Ville');
  await expect(card(page, other)).toContainText(/sur 5.*avis/);
});

test('following a neighbourhood can be started and stopped', async ({ page }) => {
  await enterAs(page, 'résident');
  await page.goto('/residents');
  const follows = page.getByRole('list', { name: 'Vos suivis' });
  const name = test.info().project.name === 'bureau' ? 'Anjou' : 'Lachine';
  await page.getByLabel('Quartier ou type de travaux à suivre').selectOption(name);
  await page.getByRole('button', { name: 'Suivre', exact: true }).click();
  await expect(follows).toContainText(name);
  await page.reload();
  await page.getByRole('button', { name: `Ne plus suivre ${name}` }).click();
  await expect(page.getByRole('button', { name: `Ne plus suivre ${name}` })).toHaveCount(0);
});

test('the city filters its reports and reads its dashboard', async ({ page }) => {
  await enterAs(page, 'agent de la Ville');
  await page.goto('/stpm');
  await page.getByLabel('Chercher une adresse ou un mot').fill('masson');
  await expect(page.getByText('Aucun problème ici.')).toBeVisible();
  await page.getByLabel('Étape').selectOption('TERMINE');
  await expect(card(page, '75 Rue Masson')).toBeVisible();
  await page.getByRole('button', { name: 'Effacer les filtres' }).click();
  await expect(page.getByLabel('Étape')).toHaveValue('');

  await page.goto('/stpm/tableau');
  await expect(page.getByText('Délai moyen')).toBeVisible();
  await expect(page.getByRole('table', { name: 'Par quartier' }).getByRole('row', { name: /Rosemont/ })).toBeVisible();
});

test('an address that already names the neighbourhood does not repeat it', async ({ page }) => {
  const place = testPlace();
  await enterAs(page, 'résident');
  await page.goto('/residents/signaler');
  await page.getByLabel('Type de problème').selectOption({ label: 'Chaussée, nid-de-poule' });
  await page.getByLabel('Lieu du problème').fill(place.toLowerCase());
  await page.getByLabel('Quartier', { exact: true }).selectOption('Villeray');
  await page.getByLabel('Description du problème').fill('Un grand trou dans la chaussée');
  await page.getByRole('button', { name: 'Signaler le problème' }).click();
  await page.waitForURL(/\/signalements\/\d+$/);
  await expect(page.getByText(place.toLowerCase().replace(/villeray$/, 'Villeray'), { exact: true })).toBeVisible();
});

test('filter labels and dashboard figures are not cut or split', async ({ page }) => {
  // Petit portable : c'est là que les colonnes sont les plus étroites sur ordinateur.
  if (page.viewportSize()!.width > 1100) await page.setViewportSize({ width: 1100, height: 760 });
  await enterAs(page, 'prestataire');
  // Largeur libre une fois le plus long choix écrit ; 18 px pour la flèche du navigateur.
  const spare = () => page.getByLabel('Filtrer par priorité').evaluate((select: HTMLSelectElement) => {
    const style = getComputedStyle(select);
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = `${style.fontSize} ${style.fontFamily}`;
    const widest = Math.max(...Array.from(select.options, (option) => pen.measureText(option.text).width));
    return select.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 18 - widest;
  });
  await expect.poll(spare).toBeGreaterThanOrEqual(0);

  await enterAs(page, 'agent de la Ville');
  await page.goto('/stpm/tableau');
  await expect(page.getByText('Délai moyen')).toBeVisible();
  const lines = await page.locator('dd.font-bold').evaluateAll((values) =>
    values.map((value) => Math.round(value.getBoundingClientRect().height / parseFloat(getComputedStyle(value).lineHeight))));
  expect(lines).toEqual([1, 1, 1, 1, 1]);
});
