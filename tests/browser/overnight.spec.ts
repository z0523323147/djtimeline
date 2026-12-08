import type { Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { login, mock, url } from './cloud-fixture';
import { expect, test } from './fixtures';

async function openApp(page: Page, surface: string) {
  if (surface.startsWith('offline')) {
    await page.goto(pathToFileURL(resolve('dist/party-map.html')).href);
  } else {
    await mock(page);
    await page.goto(url(surface));
    await login(page, 'a@example.test');
  }
}

async function showPlans(page: Page, surface: string) {
  if (!surface.endsWith('-phone')) return;
  const toggle = page.locator('.mobile-plans');
  await expect(toggle).toBeVisible();
  if (await toggle.getAttribute('aria-expanded') === 'false') await toggle.click();
}

async function reopen(page: Page, surface: string, name: string) {
  await page.reload();
  await showPlans(page, surface);
  await page.getByRole('button', {name:`Open ${name}`, exact:true}).click();
}

async function add(page: Page, title: string, genre: string, time: string, day: number) {
  await page.getByRole('button', {name:'+ Add track', exact:true}).click();
  const dialog = page.locator('.track-dialog');
  await dialog.getByLabel('Track name').fill(title);
  await dialog.getByLabel('Genre', {exact:true}).fill(genre);
  await dialog.getByLabel('Start time', {exact:true}).fill(time);
  await expect(dialog.getByLabel('Start day', {exact:true})).toHaveValue(String(day));
  await dialog.getByRole('button', {name:'Add track', exact:true}).click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.plan-toolbar [role=status]')).toHaveText(/^Saved (on this browser|to account)$/);
}

async function importBackup(page: Page, backup: {format:string;version:number;plans:unknown[]}) {
  await page.getByRole('button', {name:'Import notes / backup'}).click();
  await page.getByLabel('Text / backup file').setInputFiles({
    name:'overnight.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(backup)),
  });
  await page.getByRole('button', {name:'Preview import'}).click();
  await page.getByRole('button', {name:/Import to (account|browser)/}).click();
}

async function exportBackup(page: Page) {
  await page.getByLabel('More plan actions').click();
  await page.getByRole('button', {name:'Export plan…', exact:true}).click({timeout:5000});
  const exportDialog = page.locator('.plan-export-dialog');
  await expect(exportDialog.getByRole('radio', {name:/JSON/})).toBeChecked();
  const [download] = await Promise.all([
    page.waitForEvent('download', {timeout:7000}), exportDialog.getByRole('button', {name:'Download', exact:true}).click({timeout:5000}),
  ]);
  return JSON.parse(await readFile(await download.path(), 'utf8'));
}

test('QA-01: exact midnight stays at the correct ruler position after reopen', async ({page}, {project}) => {
  const surface = project.name;
  await page.clock.setFixedTime(new Date(2025, 3, 4, 23, 35));
  await openApp(page, surface);
  for (const time of ['23:35','23:00']) {
    const plan = 'Midnight from ' + time;
    await showPlans(page, surface);
    await page.getByLabel('New plan name').fill(plan);
    await page.getByRole('button', {name:'Create plan', exact:true}).click();
    await page.clock.setFixedTime(new Date(2025, 3, 4, 23, Number(time.slice(-2))));
    await add(page,'Late','House',time,0);
    await page.clock.setFixedTime(new Date(2025, 3, 5, 0, 0));
    await add(page,'Midnight','Hip hop','00:00',1);
    const anchors = page.locator('.hour-label');
    await expect(anchors).toHaveText([time,'00:00']);
    const midnight = anchors.last();
    await expect(midnight).toHaveAttribute('data-minute','1440');
    const first = Number(await anchors.first().getAttribute('data-minute'));
    expect(1440 - first).toBe(time === '23:35' ? 25 : 60);
    const ruler = page.getByRole('group', {name:'Party time ruler'});
    const width = Number((await ruler.getAttribute('viewBox'))!.split(' ')[2]) - 12;
    expect(Number(await midnight.getAttribute('x'))).toBe(width);
    if (time === '23:35') {
      await add(page,'Later','100','00:05',1);
      const ticks = anchors.filter({hasText:'00:00'});
      expect(Number(await ticks.getAttribute('x')) / width).toBeCloseTo(25/30);
      const sections = page.locator('[data-ruler-section]');
      await sections.nth(0).click();
      await sections.nth(1).press('Space');
      await expect(sections.nth(1)).toHaveAttribute('aria-pressed','true');
      await sections.nth(2).press('Enter');
      await expect(sections.nth(2)).toHaveAttribute('aria-pressed','true');
    }
    await reopen(page,surface,plan);
    await expect(page.locator('#tracks .title')).toHaveText(time === '23:35' ? ['Late','Midnight','Later'] : ['Late','Midnight']);
  }
});

test('QA-02: old incorrect midnight stays intact until edited, then survives export and restore', async ({page}, {project}) => {
  const surface = project.name;
  await openApp(page,surface);
  await showPlans(page,surface);
  const original = 'Saved overnight fixture';
  const track = (title:string, genre:string, start:number) => ({
    uid:randomUUID(),kind:'song',title,originalTitle:title,isBanger:false,isToDownload:false,isMyIdea:false,timing:{start,genre},
  });
  const late = track('Saved late','House',1415);
  const midnight = track('Saved midnight','Hip hop',0);
  await importBackup(page,{format:'party-map',version:1,plans:[{name:original,document:{version:2,events:[late,midnight]}}]});
  const titles = page.locator('#tracks .title');
  await expect(titles).toHaveText(['Saved midnight','Saved late']);
  await reopen(page,surface,original);
  await expect(titles).toHaveText(['Saved midnight','Saved late']);
  const dialog = page.locator('.track-dialog');
  await page.getByRole('button', {name:'Edit Saved midnight',exact:true}).click();
  const startDay = dialog.getByLabel('Start day',{exact:true});
  await expect(startDay).toHaveValue('0');
  await startDay.selectOption('1');
  await dialog.getByLabel('Track name').fill('Corrected midnight');
  await dialog.getByRole('button', {name:'Save track'}).click();
  await expect(page.locator('.plan-toolbar [role=status]')).toHaveText(/^Saved (on this browser|to account)$/);
  await page.getByRole('button', {name:'Edit Saved late',exact:true}).click();
  await expect(startDay).toHaveValue('0');
  await dialog.getByLabel('Track name').fill('Corrected late');
  await dialog.getByRole('button', {name:'Save track'}).click();
  await expect(page.locator('.plan-toolbar [role=status]')).toHaveText(/^Saved (on this browser|to account)$/);
  await reopen(page,surface,original);
  await expect(titles).toHaveText(['Corrected late','Corrected midnight']);
  await expect(page.locator('.hour-label')).toHaveText(['23:35','00:00']);
  const backup = await exportBackup(page);
  expect(backup.plans[0].document.events.map((event:{uid:string;timing:{start:number}}) => [event.uid,event.timing.start]))
    .toEqual([[late.uid,1415],[midnight.uid,1440]]);
  await page.getByRole('button', {name:'My plans', exact:true}).click();
  backup.plans[0].name = 'Restored overnight fixture';
  await importBackup(page,backup);
  await expect(page.locator('#cloud-plan-title')).toHaveText('Restored overnight fixture');
  await expect(titles).toHaveText(['Corrected late','Corrected midnight']);
  await expect(page.locator('.hour-label')).toHaveText(['23:35','00:00']);
});
