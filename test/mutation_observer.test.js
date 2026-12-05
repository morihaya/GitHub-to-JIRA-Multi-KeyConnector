/**
 * @jest-environment jsdom
 */

describe('Mutation Observer functionality', () => {
  // We don't need to import functions from content.js for this test

  beforeEach(() => {
    // Reset document body for each test
    document.body.innerHTML = `
      <div id="test-container"></div>
    `;

    // Define resetMocks if it doesn't exist
    if (typeof resetMocks !== 'function') {
      global.resetMocks = function() {
        if (chrome && chrome.storage && chrome.storage.sync) {
          if (chrome.storage.sync.get.mockReset) chrome.storage.sync.get.mockReset();
          if (chrome.storage.sync.set.mockReset) chrome.storage.sync.set.mockReset();
        }
        if (chrome && chrome.runtime) {
          chrome.runtime.lastError = null;
        }
        // Mock console methods
        console.error = jest.fn();
        console.log = jest.fn();
      };
    }

    // Reset chrome mocks if needed
    if (chrome && chrome.storage && chrome.storage.sync) {
      if (chrome.storage.sync.get.mockReset) chrome.storage.sync.get.mockReset();
      if (chrome.storage.sync.set.mockReset) chrome.storage.sync.set.mockReset();
    }
    if (chrome && chrome.runtime) {
      chrome.runtime.lastError = null;
    }

    // Mock console methods
    console.error = jest.fn();
    console.log = jest.fn();

    // Mock the MutationObserver
    const mockObserve = jest.fn();
    const mockDisconnect = jest.fn();

    global.MutationObserver = jest.fn(() => {
      return {
        observe: mockObserve,
        disconnect: mockDisconnect,
        timeout: null
      };
    });

    // Make the mock observe function available on the prototype so it's properly tracked
    MutationObserver.prototype.observe = mockObserve;

    // Import the script to initialize MutationObserver
    jest.isolateModules(() => {
      require('../content');
    });
  });

  test('MutationObserver is initialized when content is loaded', () => {
    // Check if MutationObserver was initialized
    expect(MutationObserver).toHaveBeenCalled();

    // Check if observe was called with the document (single observer handles
    // both navigation detection and dynamically loaded content)
    expect(MutationObserver.prototype.observe).toHaveBeenCalledWith(document, {
      subtree: true,
      childList: true
    });
  });

  test('converts a dynamically added pull request heading', () => {
    jest.useFakeTimers();
    chrome.storage.sync.get.mockImplementation((defaults, callback) => {
      callback({ jiraUrl: 'https://test.atlassian.net/', jiraKeys: ['PROJECT'] });
    });
    const heading = document.createElement('h1');
    heading.setAttribute('data-component', 'Heading');
    heading.innerHTML = '<span data-component="Text">【PROJECT-123】Title</span>';
    document.getElementById('test-container').appendChild(heading);

    MutationObserver.mock.calls[0][0]([{ addedNodes: [heading] }]);
    jest.advanceTimersByTime(300);

    expect(heading.querySelector('a').href).toBe('https://test.atlassian.net/browse/PROJECT-123');
    jest.useRealTimers();
  });
});
