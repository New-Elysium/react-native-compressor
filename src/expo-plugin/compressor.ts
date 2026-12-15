//@ts-ignore
import { ConfigPlugin, createRunOncePlugin, withAndroidManifest } from '@expo/config-plugins';
import { replaceLameApplicationAttributes } from './manifest';
const pkg = require('../../../package.json');

type Props = {};

const withCompressor: ConfigPlugin<Props> = (config: any) =>
  withAndroidManifest(config, (modConfig) => {
    replaceLameApplicationAttributes(modConfig.modResults);
    return modConfig;
  });

export default createRunOncePlugin(withCompressor, pkg.name, pkg.version);
