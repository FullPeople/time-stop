import OBR from "@owlbear-rodeo/sdk";

const PLUGIN_ID = "com.time-stop";
const META_KEY = `${PLUGIN_ID}/state`;
const LOCK_TAG = `${PLUGIN_ID}/locked-by-timestop`;
const MODAL_ID = `${PLUGIN_ID}/overlay`;
const BROADCAST_ON = `${PLUGIN_ID}/on`;
const BROADCAST_OFF = `${PLUGIN_ID}/off`;

async function isTimeStopActive(): Promise<boolean> {
  const meta = await OBR.scene.getMetadata();
  return !!(meta[META_KEY] as any)?.active;
}

async function showOverlay(isGM: boolean) {
  await OBR.modal.open({
    id: MODAL_ID,
    url: `${import.meta.env.BASE_URL}overlay.html`,
    fullScreen: true,
    hidePaper: true,
    hideBackdrop: true,
    disablePointerEvents: isGM,
  });
}

async function hideOverlay() {
  await OBR.modal.close(MODAL_ID);
}

// Lock all CHARACTER/MOUNT items, tag which ones we locked so we can unlock only those
async function lockCharacterItems() {
  const items = await OBR.scene.items.getItems(
    (item) =>
      (item.layer === "CHARACTER" || item.layer === "MOUNT") && !item.locked
  );
  if (items.length === 0) return;
  const ids = items.map((i) => i.id);
  await OBR.scene.items.updateItems(ids, (drafts) => {
    for (const d of drafts) {
      d.locked = true;
      d.metadata[LOCK_TAG] = true;
    }
  });
}

// Unlock only the items WE locked (preserve items that were already locked)
async function unlockCharacterItems() {
  const items = await OBR.scene.items.getItems(
    (item) => item.metadata[LOCK_TAG] === true
  );
  if (items.length === 0) return;
  const ids = items.map((i) => i.id);
  await OBR.scene.items.updateItems(ids, (drafts) => {
    for (const d of drafts) {
      d.locked = false;
      delete d.metadata[LOCK_TAG];
    }
  });
}

OBR.onReady(async () => {
  const role = await OBR.player.getRole();
  const isGM = role === "GM";

  async function turnOn() {
    await OBR.scene.setMetadata({ [META_KEY]: { active: true } });
    await OBR.broadcast.sendMessage(BROADCAST_ON, {});
    await showOverlay(true);
    // GM locks items so players can't move them even mid-drag
    await lockCharacterItems();
    OBR.notification.show("时停模式已开启");
  }

  async function turnOff() {
    await OBR.scene.setMetadata({ [META_KEY]: { active: false } });
    await OBR.broadcast.sendMessage(BROADCAST_OFF, {});
    await hideOverlay();
    await unlockCharacterItems();
    OBR.notification.show("时停已结束");
  }

  // Right-click empty space ONLY — keep character right-click menu uncluttered.
  OBR.contextMenu.create({
    id: `${PLUGIN_ID}/toggle`,
    icons: [{
      icon: `${import.meta.env.BASE_URL}icon.svg`,
      label: "开启/关闭时停",
      filter: { roles: ["GM"], min: 0, max: 0 },
    }],
    onClick: async () => {
      (await isTimeStopActive()) ? await turnOff() : await turnOn();
    },
  });

  // Players: on ON broadcast, force deselect + show overlay
  OBR.broadcast.onMessage(BROADCAST_ON, async () => {
    if (!isGM) {
      // Force-clear selection to interrupt any ongoing drag
      try { await OBR.player.deselect(); } catch {}
      await showOverlay(false);
    }
  });

  OBR.broadcast.onMessage(BROADCAST_OFF, async () => {
    await hideOverlay();
  });

  // Mid-scene join: check existing state
  const checkState = async () => {
    const ready = await OBR.scene.isReady();
    if (!ready) return;
    if (await isTimeStopActive()) {
      if (!isGM) { try { await OBR.player.deselect(); } catch {} }
      await showOverlay(isGM);
    }
  };

  await checkState();
  OBR.scene.onReadyChange(async (ready) => {
    if (ready) await checkState();
  });
});
