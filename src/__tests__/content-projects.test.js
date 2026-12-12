import { describe, it, expect } from 'vitest';
import {
  ContentError,
  addPhoto,
  createProject,
  editProject,
  nextPhotoName,
  removePhoto,
  reorderPhotos,
  setAlt,
  setCover,
  setStage,
  stageProblems,
} from '../../scripts/content/projects.mjs';

const cover = { type: 'img', name: 'hero', alt: 'Finished bench' };
const bench = {
  id: 'bench',
  title: 'Bench',
  description: 'A bench.',
  hero: cover,
  images: [cover, { type: 'img', name: 'detail-1', alt: 'Dovetail' }, { type: 'fbx', file: 'bench.fbx', thumb: 'bench_preview', alt: 'Model' }],
  materials: ['Walnut', 'Maple'],
  techniques: ['Dovetails'],
};

describe('editing tags', () => {
  it('adds and removes only the named tags', () => {
    const updated = editProject(bench, { addMaterials: ['Cherry'], removeMaterials: ['Maple'] });
    expect(updated.materials).toEqual(['Walnut', 'Cherry']);
    expect(updated.techniques).toEqual(['Dovetails']);
    expect(updated.title).toBe('Bench');
  });

  it('refuses to remove a tag the project does not have, so typos are caught', () => {
    expect(() => editProject(bench, { removeMaterials: ['Wallnut'] })).toThrow(ContentError);
  });

  it('refuses to add a tag twice', () => {
    expect(() => editProject(bench, { addTechniques: ['Dovetails'] })).toThrow(/already has/);
  });

  it('ignores stray spaces when spotting a duplicate tag', () => {
    expect(() => editProject(bench, { addMaterials: [' Walnut'] })).toThrow(/already has/);
  });

  it('ignores stray spaces when removing a tag', () => {
    expect(editProject(bench, { removeMaterials: ['Walnut '] }).materials).toEqual(['Maple']);
  });
});

describe('editing the kind of project', () => {
  it('switches a project between wood and laser', () => {
    expect(editProject(bench, { kind: 'laser' }).kind).toBe('laser');
  });

  it('refuses a kind it does not know', () => {
    expect(() => editProject(bench, { kind: 'Laser' })).toThrow(/wood or laser/);
  });
});

describe('hiding a project', () => {
  it('hides a project and shows it again without leaving a trace', () => {
    const hidden = editProject(bench, { hidden: true });
    expect(hidden.hidden).toBe(true);
    expect(editProject(hidden, { hidden: false })).toEqual(bench);
  });
});

describe('naming new photos', () => {
  it('continues after the highest detail number in use', () => {
    expect(nextPhotoName(bench)).toBe('detail-2');
  });

  it('skips numbers already processed but not shown, so old copies are never overwritten', () => {
    expect(nextPhotoName(bench, { hero: {}, 'detail-1': {}, 'detail-5': {} })).toBe('detail-6');
  });
});

describe('cover photo', () => {
  it('refuses to remove the cover photo', () => {
    expect(() => removePhoto(bench, 'hero')).toThrow(/set-cover/);
  });

  it('changes the card image without moving any photos', () => {
    const updated = setCover(bench, 'detail-1');
    expect(updated.hero.name).toBe('detail-1');
    expect(updated.images).toEqual(bench.images);
  });

  it('adds a new cover at the end, leaving the order alone', () => {
    const updated = addPhoto(bench, { name: 'detail-2', alt: 'Glue-up', cover: true });
    expect(updated.hero.name).toBe('detail-2');
    expect(updated.images.map((image) => image.name ?? image.file)).toEqual(['hero', 'detail-1', 'bench.fbx', 'detail-2']);
  });

  it('keeps the cover alt text in step with the photo list', () => {
    const updated = setAlt(bench, 'hero', 'Walnut bench in the living room');
    expect(updated.hero.alt).toBe('Walnut bench in the living room');
    expect(updated.images[0].alt).toBe('Walnut bench in the living room');
  });
});

describe('ordering photos', () => {
  it('puts photos and models in the given order, keeping the cover', () => {
    const updated = reorderPhotos(bench, ['bench.fbx', 'detail-1', 'hero']);
    expect(updated.images.map((image) => image.name ?? image.file)).toEqual(['bench.fbx', 'detail-1', 'hero']);
    expect(updated.hero.name).toBe('hero');
  });

  it('refuses an order that leaves a photo out, so nothing disappears by accident', () => {
    expect(() => reorderPhotos(bench, ['bench.fbx', 'hero'])).toThrow(/missing: detail-1/);
  });

  it('refuses names that are not in the project or are listed twice', () => {
    expect(() => reorderPhotos(bench, ['hero', 'hero', 'detail-1', 'bench.fbx'])).toThrow(/listed twice: hero/);
    expect(() => reorderPhotos(bench, ['hero', 'detail-1', 'bench.fbx', 'detail-9'])).toThrow(/not in bench: detail-9/);
  });
});

describe('stages', () => {
  const names = (project) => project.images.map((image) => image.name ?? image.file);
  const staged = setStage(setStage(bench, 'final', ['hero']), 'plan', ['bench.fbx']);

  it('moves photos into plan, in progress, final order and keeps the order within a stage', () => {
    const updated = setStage(staged, 'in-progress', ['detail-1']);
    expect(names(updated)).toEqual(['bench.fbx', 'detail-1', 'hero']);
  });

  it('puts in-progress photos in day order', () => {
    const withTwo = addPhoto(setStage(staged, 'in-progress', ['detail-1'], { day: 2 }), {
      name: 'detail-2',
      alt: 'Glue-up',
      stage: 'in-progress',
      day: 1,
    });
    expect(names(withTwo)).toEqual(['bench.fbx', 'detail-2', 'detail-1', 'hero']);
  });

  it('adds a staged photo at the end of its stage', () => {
    const updated = addPhoto(setStage(staged, 'in-progress', ['detail-1']), { name: 'detail-2', alt: 'Glue-up', stage: 'plan' });
    expect(names(updated)).toEqual(['bench.fbx', 'detail-2', 'detail-1', 'hero']);
  });

  it('keeps the cover in step with its stage', () => {
    expect(staged.hero).toEqual({ ...cover, stage: 'final' });
  });

  it('clears the day when a photo leaves in progress', () => {
    const moved = setStage(setStage(staged, 'in-progress', ['detail-1'], { day: 1 }), 'final', ['detail-1']);
    expect(moved.images.find((image) => image.name === 'detail-1')).toEqual({ type: 'img', name: 'detail-1', alt: 'Dovetail', stage: 'final' });
  });

  it('refuses a stage name it does not know', () => {
    expect(() => setStage(bench, 'build', ['hero'])).toThrow(/isn't a stage/);
  });

  it('only gives a day to in-progress photos', () => {
    expect(() => setStage(bench, 'plan', ['hero'], { day: 1 })).toThrow(/Only in-progress/);
  });

  it('refuses an order that mixes up the stages', () => {
    const updated = setStage(staged, 'in-progress', ['detail-1']);
    expect(() => reorderPhotos(updated, ['detail-1', 'bench.fbx', 'hero'])).toThrow(/mixes up the stages/);
  });

  it('reports photos left without a stage once a project uses stages', () => {
    expect(stageProblems(bench)).toEqual([]);
    expect(stageProblems(staged)).toEqual(['no stage on detail-1']);
  });

  it('reports in-progress photos left without a day once some have one', () => {
    const mixed = addPhoto(setStage(staged, 'in-progress', ['detail-1'], { day: 1 }), { name: 'detail-2', alt: 'Glue-up', stage: 'in-progress' });
    expect(stageProblems(mixed)).toEqual(['no day on detail-2']);
  });
});

describe('new projects', () => {
  const details = { title: 'Desk', description: 'A desk.', cover: { name: 'hero', alt: 'Desk' } };

  it('adds the project at the end so it shows first on the site', () => {
    const projects = createProject([bench], { id: 'walnut-desk', ...details });
    expect(projects.map((p) => p.id)).toEqual(['bench', 'walnut-desk']);
    expect(projects[1].hero).toEqual({ type: 'img', name: 'hero', alt: 'Desk' });
  });

  it('makes a woodworking project unless told otherwise', () => {
    expect(createProject([], { id: 'walnut-desk', ...details })[0].kind).toBe('wood');
    expect(createProject([], { id: 'lake-map', kind: 'laser', ...details })[0].kind).toBe('laser');
  });

  it('refuses a kind of project it does not know', () => {
    expect(() => createProject([], { id: 'walnut-desk', kind: 'metal', ...details })).toThrow(/wood or laser/);
  });

  it('refuses an id that already exists', () => {
    expect(() => createProject([bench], { id: 'bench', ...details })).toThrow(/already exists/);
  });

  it('refuses ids that would make bad links', () => {
    expect(() => createProject([bench], { id: 'Walnut Desk', ...details })).toThrow(/can't be a project id/);
  });

  it('requires alt text on every photo', () => {
    expect(() => addPhoto(bench, { name: 'detail-2', alt: '' })).toThrow(/alt/);
  });
});
