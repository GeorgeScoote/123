import { expect } from 'chai';
import { ethers } from 'hardhat';

describe('PrivacySentiment', function () {
  it('deploys', async function () {
    const Factory = await ethers.getContractFactory('PrivacySentiment');
    const c = await Factory.deploy();
    await c.waitForDeployment();
    expect(await c.getAddress()).to.be.properAddress;
  });
});
