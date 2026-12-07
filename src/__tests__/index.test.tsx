import { DeviceEventEmitter, NativeModules } from 'react-native';

// The native modules emit through the device event emitter; the jest preset's NativeEventEmitter
// forwards to it, so emitting here reaches the plugin's listeners.
const emit = (eventName: string, body: object) => DeviceEventEmitter.emit(eventName, body);

function mockFullscreenModule(instanceId: string) {
  return {
    createInstance: jest.fn().mockResolvedValue(instanceId),
    load: jest.fn().mockResolvedValue(null),
    show: jest.fn().mockResolvedValue(null),
    isLoaded: jest.fn().mockResolvedValue(null),
    disposeInstance: jest.fn(),
    addListener: jest.fn(),
    removeListeners: jest.fn(),
  };
}

describe('bidmad-rn-plugin', () => {
  afterEach(() => {
    delete NativeModules.RNBidmadInterstitialModule;
    delete NativeModules.RNBidmadRewardModule;
    jest.resetModules();
  });

  it('imports without the native modules and explains how to link them on use', async () => {
    const plugin = require('../index');
    expect(plugin.RNBidmadInterstitial).toBeDefined();
    await expect(plugin.RNBidmadInterstitial.create('ios-zone', 'android-zone')).rejects.toThrow(
      /doesn't seem to be linked/
    );
  });

  it('routes interstitial events to their own instance, including onClick and onShowFail', async () => {
    const nativeModule = mockFullscreenModule('A');
    NativeModules.RNBidmadInterstitialModule = nativeModule;
    const { RNBidmadInterstitial } = require('../index');

    const first = await RNBidmadInterstitial.create('ios-zone', 'android-zone');
    nativeModule.createInstance.mockResolvedValue('B');
    const second = await RNBidmadInterstitial.create('ios-zone', 'android-zone');

    const firstCallbacks = { onLoad: jest.fn(), onClick: jest.fn(), onShowFail: jest.fn() };
    const secondCallbacks = { onLoad: jest.fn() };
    first.setCallbacks(firstCallbacks);
    second.setCallbacks(secondCallbacks);

    emit('BidmadInterstitialCallback', { instanceId: 'A', action: 'onInterstitialLoad' });
    emit('BidmadInterstitialCallback', { instanceId: 'A', action: 'onInterstitialClick' });
    emit('BidmadInterstitialCallback', {
      instanceId: 'A',
      action: 'onInterstitialShowFail',
      error: 'not loaded',
    });

    expect(firstCallbacks.onLoad).toHaveBeenCalledTimes(1);
    expect(firstCallbacks.onClick).toHaveBeenCalledTimes(1);
    expect(firstCallbacks.onShowFail).toHaveBeenCalledWith('not loaded', undefined, undefined);
    expect(secondCallbacks.onLoad).not.toHaveBeenCalled();
  });

  it('passes the ad info and error codes the SDK reports', async () => {
    NativeModules.RNBidmadInterstitialModule = mockFullscreenModule('I');
    const { RNBidmadInterstitial } = require('../index');

    const ad = await RNBidmadInterstitial.create('ios-zone', 'android-zone');
    const callbacks = { onLoad: jest.fn(), onLoadFail: jest.fn() };
    ad.setCallbacks(callbacks);

    emit('BidmadInterstitialCallback', {
      instanceId: 'I',
      action: 'onInterstitialLoad',
      info: { adNetworkName: 'AdMob', adType: 'interstitial', zoneId: 'zone', vpc: 0.5, vpi: 1 },
    });
    emit('BidmadInterstitialCallback', {
      instanceId: 'I',
      action: 'onInterstitialLoadFail',
      error: 'no fill',
      errorCode: 3,
    });

    expect(callbacks.onLoad).toHaveBeenCalledWith({
      adNetworkName: 'AdMob',
      adType: 'interstitial',
      zoneId: 'zone',
      vpc: 0.5,
      vpi: 1,
      requestedBannerAdSize: undefined,
      loadedBannerAdSize: undefined,
    });
    expect(callbacks.onLoadFail).toHaveBeenCalledWith('no fill', 3);
  });

  it('removes the event listener on dispose', async () => {
    const nativeModule = mockFullscreenModule('R');
    NativeModules.RNBidmadRewardModule = nativeModule;
    const { RNBidmadReward } = require('../index');

    const reward = await RNBidmadReward.create('ios-zone', 'android-zone');
    const callbacks = { onComplete: jest.fn() };
    reward.setCallbacks(callbacks);
    reward.dispose();

    emit('BidmadRewardCallback', { instanceId: 'R', action: 'onRewardComplete' });

    expect(callbacks.onComplete).not.toHaveBeenCalled();
    expect(nativeModule.disposeInstance).toHaveBeenCalledWith('R');
    expect(DeviceEventEmitter.listenerCount('BidmadRewardCallback')).toBe(0);
  });

  it('reports isLoaded as a boolean', async () => {
    NativeModules.RNBidmadRewardModule = mockFullscreenModule('R');
    const { RNBidmadReward } = require('../index');

    const reward = await RNBidmadReward.create('ios-zone', 'android-zone');
    await expect(reward.isLoaded()).resolves.toBe(false);
  });
});
