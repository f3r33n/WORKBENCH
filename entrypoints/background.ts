// Microsoft Edge Extension Integration

interface EdgeSidePanelApi {
  setPanelBehavior?: (options: { openPanelOnActionClick: boolean }) => Promise<void>;
}

/**
 * Configures Microsoft Edge's Side Panel API so clicking the extension toolbar
 * icon opens WORKBENCH directly in the browser sidebar instead of a popup or tab.
 */
async function configureEdgeSidePanel(): Promise<void> {
  const edgeChrome = (globalThis as { chrome?: { sidePanel?: EdgeSidePanelApi } }).chrome;
  const edgeSidePanel = edgeChrome?.sidePanel;
  if (!edgeSidePanel?.setPanelBehavior) {
    return;
  }

  try {
    await edgeSidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (error) {
    console.warn('WORKBENCH: Unable to configure sidePanel behavior.', error);
  }
}

export default defineBackground(() => {
  void configureEdgeSidePanel();

  browser.runtime.onInstalled.addListener(() => {
    void configureEdgeSidePanel();
  });

  if (browser.runtime.onStartup) {
    browser.runtime.onStartup.addListener(() => {
      void configureEdgeSidePanel();
    });
  }
});
