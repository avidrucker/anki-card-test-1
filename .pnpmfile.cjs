// vitest 4 lists vite (>= 6) as both a dependency and a peer dependency. pnpm
// satisfies the peer with the project's vite 4, which vitest cannot run on.
// Dropping the peer entry makes vitest install its own vite, as npm did.
module.exports = {
  hooks: {
    readPackage(pkg) {
      if (pkg.name === 'vitest' && pkg.peerDependencies) delete pkg.peerDependencies.vite;
      return pkg;
    },
  },
};
