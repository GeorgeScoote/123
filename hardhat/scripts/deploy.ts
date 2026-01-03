import { ethers } from 'hardhat';

async function main() {
  const Factory = await ethers.getContractFactory('PrivacySentiment');
  const contract = await Factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`PrivacySentiment deployed to: ${address}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
