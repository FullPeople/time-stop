import OBR from "@owlbear-rodeo/sdk";

const PLUGIN_ID = "com.time-stop";
const META_KEY = `${PLUGIN_ID}/state`;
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
    // GM: pointer events pass through so GM can still operate
    // Player: modal blocks all interaction
    disablePointerEvents: isGM,
  });
}

async function hideOverlay() {
  await OBR.modal.close(MODAL_ID);
}

OBR.onReady(async () => {
  const role = await OBR.player.getRole();
  const isGM = role === "GM";

  // Right-click empty space: toggle time stop (GM only)
  OBR.contextMenu.create({
    id: `${PLUGIN_ID}/toggle`,
    icons: [
      {
        icon: `${import.meta.env.BASE_URL}icon.svg`,
        label: "开启/关闭时停",
        filter: {
          roles: ["GM"],
          min: 0,
          max: 0,
        },
      },
    ],
    onClick: async () => {
      const active = await isTimeStopActive();

      if (active) {
        // Turn off
        await OBR.scene.setMetadata({ [META_KEY]: { active: false } });
        await OBR.broadcast.sendMessage(BROADCAST_OFF, {});
        await hideOverlay();
        OBR.notification.show("时停已结束");
      } else {
        // Turn on
        await OBR.scene.setMetadata({ [META_KEY]: { active: true } });
        await OBR.broadcast.sendMessage(BROADCAST_ON, {});
        await showOverlay(true); // GM gets pointer-events pass-through
        OBR.notification.show("时停模式已开启");
      }
    },
  });

  // Also register on right-click items for convenience
  OBR.contextMenu.create({
    id: `${PLUGIN_ID}/toggle-item`,
    icons: [
      {
        icon: `${import.meta.env.BASE_URL}icon.svg`,
        label: "开启/关闭时停",
        filter: {
          roles: ["GM"],
        },
      },
    ],
    onClick: async () => {
      const active = await isTimeStopActive();

      if (active) {
        await OBR.scene.setMetadata({ [META_KEY]: { active: false } });
        await OBR.broadcast.sendMessage(BROADCAST_OFF, {});
        await hideOverlay();
        OBR.notification.show("时停已结束");
      } else {
        await OBR.scene.setMetadata({ [META_KEY]: { active: true } });
        await OBR.broadcast.sendMessage(BROADCAST_ON, {});
        await showOverlay(true);
        OBR.notification.show("时停模式已开启");
      }
    },
  });

  // Listen for broadcasts (players)
  OBR.broadcast.onMessage(BROADCAST_ON, async () => {
    if (!isGM) {
      await showOverlay(false); // Players get blocked
    }
  });

  OBR.broadcast.onMessage(BROADCAST_OFF, async () => {
    await hideOverlay();
  });

  // On scene load, check if time stop is active (e.g., player joins mid-timestop)
  const checkState = async () => {
    const ready = await OBR.scene.isReady();
    if (!ready) return;
    const active = await isTimeStopActive();
    if (active) {
      await showOverlay(isGM);
    }
  };

  await checkState();
  OBR.scene.onReadyChange(async (ready) => {
    if (ready) await checkState();
  });
});
