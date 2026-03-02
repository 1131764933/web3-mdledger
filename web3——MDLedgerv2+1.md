创建一个DApp名叫web3——MDLedger（功过格），我们将用Ethereum sepolia，Solidity 编写智能合约，使用 Foundry 作为智能合约测试

区块链交互库： viem.sh连接到以太坊网络

身份验证与授权：使用 Web3Modal 实现 MetaMask 等钱包的连接与授权

 合约基本功能实现：

- 记录功德：记录当天的有利于完成的情况 

-  记录过失：记录当天的不利于完成的情况 -

- 功过合计：新的一天开始后，昨日功过记录自动归零，过往数据会自动汇入合计信息中。 

  

  前端框架：React，界面如下图的样子：

![功过格MDLedger](/Users/yhb/Desktop/MDLedger/功过格MDLedger.png) 





## 1. 项目概述

`web3——MDLedger（功过格）` 是一个基于区块链的 DApp，用户可以记录每天的功德与过失，并在每天结束后自动归零。过往的数据会累积到总的功过合计中，并以图表的形式展示在前端界面。

## 2. 技术栈

- **区块链网络**: Ethereum Sepolia Testnet
- **智能合约语言**: Solidity
- **开发与测试框架**: Foundry
- **区块链交互库**: viem.sh
- **身份验证与授权**: Web3Modal
- **前端框架**: React

## 3. 智能合约开发

### 3.1. Solidity 合约

MDLCoin.sol合约

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// 自定义 ERC20 代币合约，继承自 OpenZeppelin 的 ERC20
contract MDLCoin is ERC20, Ownable {
    constructor() ERC20("MDLCoin", "MDL") Ownable(msg.sender) {
        _mint(msg.sender, 10000000000 * 10**decimals());
    }

    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }
}
```

MDLedgerv2.sol

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "./MDLCoin.sol";
import "forge-std/console.sol";


contract MDLedgerV2 is Ownable {
    struct Record {
        string description;
        uint256 merits;
        int256 demerits;
        uint256 timestamp;
    }

    struct Summary {
        uint256 totalMerits;
        int256 totalDemerits;
    }

    // ERC20代币合约实例
    MDLCoin public mdlCoin;

    // 使用用户地址和日期（时间戳的日期部分）作为映射的键，uint256映射到 Record 结构体，记录不同日期的用户行为，address映射到 Summary 结构体
    //允许你根据一个以太坊地址和一个无符号整数（可能代表日期或其他编号）来访问特定的 Record 结构体
    //用于记录不同用户在不同日期的行为记录
    mapping(address => mapping(uint256 => Record)) public dailyRecordsByDate;
    mapping(address => Summary) public summaries;

    event RecordUpdated(address indexed user, uint256 merits, int256 demerits, string description, uint256 timestamp);
    event DailyRecordReset(address indexed user, uint256 totalMerits, int256 totalDemerits, uint256 date);
    event AirdropAwarded(address indexed user, uint256 amount);
    event DonationMade(address indexed from, address indexed to, uint256 amount);

    // 在构造函数中调用 Ownable 的构造函数
    constructor() Ownable(msg.sender) {
        // 部署自定义的 ERC20 代币合约实例
        mdlCoin = new MDLCoin();
    }

    function transferTokens(address to, uint256 amount) public onlyOwner {
        require(mdlCoin.transfer(to, amount), "Token transfer failed");
    }
    // 辅助函数，将时间戳转换为日期（仅保留年月日部分）忽略了小时、分钟和秒。这样可以方便地根据日期来组织和查询数据。
    function _getDate(uint256 timestamp) internal pure returns (uint256) {
        return timestamp / 1 days;
    }

    function recordMerit(uint256 _merits, string memory _description) public {
        uint256 date = _getDate(block.timestamp);

        // 更新总功德
        summaries[msg.sender].totalMerits += _merits;

        // 更新当天的功德记录
        dailyRecordsByDate[msg.sender][date].merits += _merits;
        dailyRecordsByDate[msg.sender][date].description = _description;
        dailyRecordsByDate[msg.sender][date].timestamp = block.timestamp;

        emit RecordUpdated(msg.sender, dailyRecordsByDate[msg.sender][date].merits, dailyRecordsByDate[msg.sender][date].demerits, _description, block.timestamp);

        // 检查是否需要发放空投奖励
        _checkAirdrop(msg.sender);
    }

    function recordDemerit(int256 _demerits, string memory _description) public {
        uint256 date = _getDate(block.timestamp);

        // 更新总过失
        summaries[msg.sender].totalDemerits += _demerits;

        // 更新当天的过失记录
        dailyRecordsByDate[msg.sender][date].demerits += _demerits;
        dailyRecordsByDate[msg.sender][date].description = _description;
        dailyRecordsByDate[msg.sender][date].timestamp = block.timestamp;

        emit RecordUpdated(msg.sender, dailyRecordsByDate[msg.sender][date].merits, dailyRecordsByDate[msg.sender][date].demerits, _description, block.timestamp);

        // 检查是否需要发放空投奖励
        _checkAirdrop(msg.sender);
    }

    function resetDailyRecord() public {
        uint256 date = _getDate(block.timestamp);

        emit DailyRecordReset(msg.sender, summaries[msg.sender].totalMerits, summaries[msg.sender].totalDemerits, date);

        // 重置当天的记录
        dailyRecordsByDate[msg.sender][date].merits = 0;
        dailyRecordsByDate[msg.sender][date].demerits = 0;
    }

    // 获取某用户某天的记录
    function getDailyRecord(address _user, uint256 date) public view returns (Record memory) {
        return dailyRecordsByDate[_user][date];
    }

    // 获取某用户的总功德和总过失
    function getSummary(address _user) public view returns (Summary memory) {
        return summaries[_user];
    }

    // 获取总功德
    function getTotalMerits(address _user) public view returns (uint256) {
        return summaries[_user].totalMerits;
    }

    // 获取总过失
    function getTotalDemerits(address _user) public view returns (int256) {
        return summaries[_user].totalDemerits;
    }

    // 检查并发放空投奖励
    function _checkAirdrop(address _user) internal {
        uint256 totalMerits = summaries[_user].totalMerits;
        int256 totalDemerits = summaries[_user].totalDemerits;
        int256 balance = int256(totalMerits) + totalDemerits;

        console.log("Total Merits:", totalMerits);
        console.log("Total Demerits:", totalDemerits);
        console.log("Balance:", balance);

        if (balance >= 1000) {
            uint256 airdropAmount = 10 * 10**mdlCoin.decimals();
            
            require(mdlCoin.balanceOf(address(this)) >= airdropAmount, "Insufficient balance for airdrop");
            
            require(mdlCoin.transfer(_user, airdropAmount), "Airdrop transfer failed");

            console.log("Airdropped Amount:", airdropAmount);
            console.log("User balance before airdrop:", mdlCoin.balanceOf(_user));

            emit AirdropAwarded(_user, airdropAmount);

            // 重置用户的 merits 和 demerits
            summaries[_user].totalMerits = 0;
            summaries[_user].totalDemerits = 0;

            console.log("User balance after airdrop:", mdlCoin.balanceOf(_user));
        }
    }


    function donate(address _to, uint256 _amount) public {
        require(mdlCoin.balanceOf(msg.sender) >= _amount, "Insufficient balance");
        mdlCoin.transferFrom(msg.sender, _to, _amount);
        emit DonationMade(msg.sender, _to, _amount);
    }
}

```

改进之后

### 1. `MDLCoin` 合约

在 `MDLCoin` 合约中，我们可以保留原有功能，并添加代币销毁功能，以便更好地管理代币供应。

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

// 自定义 ERC20 代币合约，继承自 OpenZeppelin 的 ERC20
contract MDLCoin is ERC20, Ownable {
    constructor() ERC20("MDLCoin", "MDL") Ownable(msg.sender){
        _mint(msg.sender, 10000000000 * 10**decimals());
    }

    // 铸造新代币，只有合约拥有者可以调用
    function mint(address to, uint256 amount) public onlyOwner {
        _mint(to, amount);
    }

    // 销毁代币，任何用户都可以调用销毁自己账户中的代币
    function burn(uint256 amount) public {
        _burn(msg.sender, amount);
    }

    // 销毁某个账户中的代币，只有合约拥有者可以调用
    function burnFrom(address account, uint256 amount) public onlyOwner {
        _burn(account, amount);
    }
}
```

我们在 `MDLedgerV2` 合约中做出以下改进：

- 增加权限控制，只有特定角色（如管理员）可以调用某些敏感函数。
- 允许动态设置空投奖励条件。
- 优化 gas 使用，减少不必要的计算。

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "./MDLCoin.sol";
import "forge-std/console.sol";

contract MDLedgerV2 is Ownable, Pausable {
    struct Record {
        string description;
        uint256 merits;
        int256 demerits;
        uint256 timestamp;
    }

    struct Summary {
        uint256 totalMerits;
        int256 totalDemerits;
    }

    // ERC20代币合约实例
    MDLCoin public mdlCoin;

    // 使用用户地址和日期（时间戳的日期部分）作为映射的键，uint256映射到 Record 结构体，记录不同日期的用户行为
    mapping(address => mapping(uint256 => Record)) public dailyRecordsByDate;
    mapping(address => Summary) public summaries;

    // 空投奖励的条件
    uint256 public airdropThreshold = 1000;
    uint256 public airdropAmount = 10 * 10**mdlCoin.decimals();

    event RecordUpdated(address indexed user, uint256 merits, int256 demerits, string description, uint256 timestamp);
    event DailyRecordReset(address indexed user, uint256 totalMerits, int256 totalDemerits, uint256 date);
    event AirdropAwarded(address indexed user, uint256 amount);
    event DonationMade(address indexed from, address indexed to, uint256 amount);

    constructor() Ownable(msg.sender)  {
        // 部署自定义的 ERC20 代币合约实例
        mdlCoin = new MDLCoin();
    }

    // 仅合约所有者可以设置空投奖励条件
    function setAirdropConditions(uint256 _threshold, uint256 _amount) public onlyOwner {
        airdropThreshold = _threshold;
        airdropAmount = _amount;
    }

    function transferTokens(address to, uint256 amount) public onlyOwner {
        require(mdlCoin.transfer(to, amount), "Token transfer failed");
    }

    // 记录功德
    function recordMerit(uint256 _merits, string memory _description) public whenNotPaused {
        uint256 date = _getDate(block.timestamp);
        _updateRecord(msg.sender, int256(_merits), 0, _description, date);
    }

    // 记录过失
    function recordDemerit(int256 _demerits, string memory _description) public whenNotPaused {
        uint256 date = _getDate(block.timestamp);
        _updateRecord(msg.sender, 0, _demerits, _description, date);
    }

    // 重置当天的记录
    function resetDailyRecord() public whenNotPaused {
        uint256 date = _getDate(block.timestamp);

        emit DailyRecordReset(msg.sender, summaries[msg.sender].totalMerits, summaries[msg.sender].totalDemerits, date);

        dailyRecordsByDate[msg.sender][date].merits = 0;
        dailyRecordsByDate[msg.sender][date].demerits = 0;
    }

    function getDailyRecord(address _user, uint256 date) public view returns (Record memory) {
        return dailyRecordsByDate[_user][date];
    }

    function getSummary(address _user) public view returns (Summary memory) {
        return summaries[_user];
    }

    function getTotalMerits(address _user) public view returns (uint256) {
        return summaries[_user].totalMerits;
    }

    function getTotalDemerits(address _user) public view returns (int256) {
        return summaries[_user].totalDemerits;
    }

    function _checkAirdrop(address _user) internal {
        uint256 totalMerits = summaries[_user].totalMerits;
        int256 totalDemerits = summaries[_user].totalDemerits;
        int256 balance = int256(totalMerits) + totalDemerits;

        console.log("Total Merits:", totalMerits);
        console.log("Total Demerits:", totalDemerits);
        console.log("Balance:", balance);

        if (balance >= int256(airdropThreshold)) {
            require(mdlCoin.balanceOf(address(this)) >= airdropAmount, "Insufficient balance for airdrop");
            require(mdlCoin.transfer(_user, airdropAmount), "Airdrop transfer failed");

            console.log("Airdropped Amount:", airdropAmount);
            console.log("User balance before airdrop:", mdlCoin.balanceOf(_user));

            emit AirdropAwarded(_user, airdropAmount);

            summaries[_user].totalMerits = 0;
            summaries[_user].totalDemerits = 0;

            console.log("User balance after airdrop:", mdlCoin.balanceOf(_user));
        }
    }

    function donate(address _to, uint256 _amount) public whenNotPaused {
        require(mdlCoin.balanceOf(msg.sender) >= _amount, "Insufficient balance");
        mdlCoin.transferFrom(msg.sender, _to, _amount);
        emit DonationMade(msg.sender, _to, _amount);
    }

    function _getDate(uint256 timestamp) internal pure returns (uint256) {
        return timestamp / 1 days;
    }

    function _updateRecord(
        address _user,
        int256 _meritsDelta,
        int256 _demeritsDelta,
        string memory _description,
        uint256 date
    ) internal {
        summaries[_user].totalMerits = uint256(int256(summaries[_user].totalMerits) + _meritsDelta);
        summaries[_user].totalDemerits += _demeritsDelta;

        dailyRecordsByDate[_user][date].merits += uint256(_meritsDelta);
        dailyRecordsByDate[_user][date].demerits += _demeritsDelta;
        dailyRecordsByDate[_user][date].description = _description;
        dailyRecordsByDate[_user][date].timestamp = block.timestamp;

        emit RecordUpdated(_user, dailyRecordsByDate[_user][date].merits, dailyRecordsByDate[_user][date].demerits, _description, block.timestamp);

        _checkAirdrop(_user);
    }

    // 合约所有者可以暂停或恢复合约的功能
    function pause() public onlyOwner {
        _pause();
    }

    function unpause() public onlyOwner {
        _unpause();
    }
}

```

### 3.2. 合约部署与测试 (Foundry)

```
# 安装 Foundry
curl -L https://foundry.paradigm.xyz | bash
foundryup

# 创建项目目录
forge init  MDLedger && cd MDLedger

```

输出结果为：

```
yhb@yhbdeMacBook-Air ~ % forge init MDLedger
Initializing /Users/yhb/MDLedger...
Installing forge-std in /Users/yhb/MDLedger/lib/forge-std (url: Some("https://github.com/foundry-rs/forge-std"), tag: None)
正克隆到 '/Users/yhb/MDLedger/lib/forge-std'...
remote: Enumerating objects: 2399, done.
remote: Counting objects: 100% (2394/2394), done.
remote: Compressing objects: 100% (842/842), done.
remote: Total 2399 (delta 1594), reused 2235 (delta 1480), pack-reused 5 (from 1)
接收对象中: 100% (2399/2399), 690.19 KiB | 1.56 MiB/s, 完成.
处理 delta 中: 100% (1594/1594), 完成.
    Installed forge-std v1.9.2
    Initialized forge project
```

新建一个文件MDLedger.sol

```
cd MDLedger/
vim src/MDLedger.sol
```

将上述 Solidity合约代码保存到 src/MDLedger.sol,编译合约

```
forge build src/MDLedger.sol
```

输出结果为：

```
yhb@yhbdeMacBook-Air MDLedger % forge build
[⠊] Compiling...
[⠰] Compiling 4 files with Solc 0.8.25
[⠔] Solc 0.8.25 finished in 1.33s
Compiler run successful!
```

原来的测试代码：

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Test.sol";
import "../src/MDLedgerV2.sol";

contract MDLedgerV2Test is Test {
    MDLedgerV2 public mdLedger;
    MDLCoin public mdlCoin;
    address public owner;
    address public user1;
    address public user2;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);
        
        mdLedger = new MDLedgerV2();
        mdlCoin = MDLCoin(address(mdLedger.mdlCoin()));

        // 使用新添加的函数来转移代币
        mdLedger.transferTokens(address(this), 10000 * 10**mdlCoin.decimals());

        // 打印代币余额以进行调试
        console.log("Test contract balance:", mdlCoin.balanceOf(address(this)));
        console.log("MDLedger contract balance:", mdlCoin.balanceOf(address(mdLedger)));
    }

    function testRecordMerit() public {
        vm.prank(user1);
        mdLedger.recordMerit(100, "Good deed");

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 100);
        assertEq(record.demerits, 0);
        assertEq(record.description, "Good deed");
        assertEq(record.timestamp, block.timestamp);

        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user1);
        assertEq(summary.totalMerits, 100);
        assertEq(summary.totalDemerits, 0);
    }

    function testRecordDemerit() public {
        vm.prank(user1);
        mdLedger.recordDemerit(-50, "Bad deed");

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 0);
        assertEq(record.demerits, -50);
        assertEq(record.description, "Bad deed");
        assertEq(record.timestamp, block.timestamp);

        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user1);
        assertEq(summary.totalMerits, 0);
        assertEq(summary.totalDemerits, -50);
    }

    function testResetDailyRecord() public {
        vm.startPrank(user1);
        mdLedger.recordMerit(100, "Good deed");
        mdLedger.resetDailyRecord();
        vm.stopPrank();

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 0);
        assertEq(record.demerits, 0);

        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user1);
        assertEq(summary.totalMerits, 100);
        assertEq(summary.totalDemerits, 0);
    }

    function testAirdrop() public {
        // 确保 MDLedger 合约有足够的代币进行空投
        mdlCoin.transfer(address(mdLedger), 100 * 10**mdlCoin.decimals());

        vm.startPrank(user1);
        
        uint256 balanceBefore = mdlCoin.balanceOf(user1);
        console.log("User1 balance before first merit:", balanceBefore);

        mdLedger.recordMerit(999, "Almost enough for airdrop");
        
        uint256 balanceAfterFirstMerit = mdlCoin.balanceOf(user1);
        console.log("User1 balance after first merit:", balanceAfterFirstMerit);
        
        mdLedger.recordMerit(1, "Trigger airdrop");
        
        uint256 balanceAfter = mdlCoin.balanceOf(user1);
        console.log("User1 balance after second merit:", balanceAfter);

        vm.stopPrank();

        assertEq(balanceAfter - balanceBefore, 10 * 10**mdlCoin.decimals(), "Airdrop amount incorrect");

        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user1);
        assertEq(summary.totalMerits, 0, "Total merits should be reset to 0");
        assertEq(summary.totalDemerits, 0, "Total demerits should be 0");

        console.log("Expected airdrop amount:", 10 * 10**mdlCoin.decimals());
    }

    function testDonate() public {
        uint256 donationAmount = 100 * 10**mdlCoin.decimals();
        
        mdlCoin.transfer(user1, donationAmount);
        
        vm.startPrank(user1);
        mdlCoin.approve(address(mdLedger), donationAmount);
        mdLedger.donate(user2, donationAmount);
        vm.stopPrank();

        assertEq(mdlCoin.balanceOf(user2), donationAmount);
    }

    function testFailDonateInsufficientBalance() public {
        uint256 donationAmount = 100 * 10**mdlCoin.decimals();
        
        vm.startPrank(user1);
        mdlCoin.approve(address(mdLedger), donationAmount);
        
        // 使用 vm.expectRevert 来捕获特定的错误消息
        vm.expectRevert("ERC20: transfer amount exceeds balance");
        mdLedger.donate(user2, donationAmount);
        
        vm.stopPrank();

        // 添加调试信息
        console.log("User1 balance:", mdlCoin.balanceOf(user1));
        console.log("Attempted donation amount:", donationAmount);
    }

    function testGetTotalMeritsAndDemerits() public {
        vm.startPrank(user1);
        mdLedger.recordMerit(100, "Good deed");
        mdLedger.recordDemerit(-50, "Bad deed");
        vm.stopPrank();

        assertEq(mdLedger.getTotalMerits(user1), 100);
        assertEq(mdLedger.getTotalDemerits(user1), -50);
    }

    function testMultipleDaysRecords() public {
        vm.startPrank(user1);
        mdLedger.recordMerit(100, "Day 1 good deed");
        vm.warp(block.timestamp + 1 days);
        mdLedger.recordMerit(200, "Day 2 good deed");
        vm.stopPrank();

        MDLedgerV2.Record memory day1Record = mdLedger.getDailyRecord(user1, (block.timestamp - 1 days) / 1 days);
        MDLedgerV2.Record memory day2Record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);

        assertEq(day1Record.merits, 100);
        assertEq(day2Record.merits, 200);

        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user1);
        assertEq(summary.totalMerits, 300);
    }
}
```



编写测试代码（test/MDLedger.t.sol）

```
cd MDLedger/
vim test/MDLedgerv2.t.sol
```

测试代码内容如下：

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Test.sol";
import "../src/MDLedgerV2.sol";

contract MDLedgerV2Test is Test {
    MDLedgerV2 public mdLedger;
    MDLCoin public mdlCoin;
    address public owner;
    address public user1;
    address public user2;

    function setUp() public {
        owner = address(this);
        user1 = address(0x1);
        user2 = address(0x2);
        
        mdLedger = new MDLedgerV2();
        mdlCoin = MDLCoin(address(mdLedger.mdlCoin()));

        // 初始代币转移到测试合约
        mdLedger.transferTokens(address(this), 10000 * 10**mdlCoin.decimals());

        // 打印代币余额以进行调试
        console.log("Test contract balance:", mdlCoin.balanceOf(address(this)));
        console.log("MDLedger contract balance:", mdlCoin.balanceOf(address(mdLedger)));
    }

    function testRecordMerit() public {
        _recordMerit(user1, 100, "Good deed");

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 100, "Merits should be 100");
        assertEq(record.demerits, 0, "Demerits should be 0");
        assertEq(record.description, "Good deed", "Description mismatch");
        assertEq(record.timestamp, block.timestamp, "Timestamp mismatch");

        _assertSummary(user1, 100, 0);
    }

    function testRecordDemerit() public {
        _recordDemerit(user1, -50, "Bad deed");

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 0, "Merits should be 0");
        assertEq(record.demerits, -50, "Demerits should be -50");
        assertEq(record.description, "Bad deed", "Description mismatch");
        assertEq(record.timestamp, block.timestamp, "Timestamp mismatch");

        _assertSummary(user1, 0, -50);
    }

    function testResetDailyRecord() public {
        _recordMerit(user1, 100, "Good deed");

        vm.prank(user1);
        mdLedger.resetDailyRecord();

        MDLedgerV2.Record memory record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);
        assertEq(record.merits, 0, "Merits should be reset to 0");
        assertEq(record.demerits, 0, "Demerits should be reset to 0");

        _assertSummary(user1, 100, 0);
    }

    function testAirdrop() public {
        // 确保 MDLedger 合约有足够的代币进行空投
        mdlCoin.transfer(address(mdLedger), 100 * 10**mdlCoin.decimals());

        vm.startPrank(user1);
        
        uint256 balanceBefore = mdlCoin.balanceOf(user1);
        console.log("User1 balance before first merit:", balanceBefore);

        mdLedger.recordMerit(999, "Almost enough for airdrop");

        uint256 balanceAfterFirstMerit = mdlCoin.balanceOf(user1);
        console.log("User1 balance after first merit:", balanceAfterFirstMerit);
        
        mdLedger.recordMerit(1, "Trigger airdrop");
        
        uint256 balanceAfter = mdlCoin.balanceOf(user1);
        console.log("User1 balance after second merit:", balanceAfter);

        vm.stopPrank();

        uint256 expectedAirdrop = 10 * 10**mdlCoin.decimals();
        assertEq(balanceAfter - balanceBefore, expectedAirdrop, "Airdrop amount incorrect");

        _assertSummary(user1, 0, 0);
        console.log("Expected airdrop amount:", expectedAirdrop);
    }

    function testDonate() public {
        uint256 donationAmount = 100 * 10**mdlCoin.decimals();
        
        mdlCoin.transfer(user1, donationAmount);
        
        vm.startPrank(user1);
        mdlCoin.approve(address(mdLedger), donationAmount);
        mdLedger.donate(user2, donationAmount);
        vm.stopPrank();

        assertEq(mdlCoin.balanceOf(user2), donationAmount, "Donation failed");
    }

    function testFailDonateInsufficientBalance() public {
        uint256 donationAmount = 100 * 10**mdlCoin.decimals();
        
        vm.startPrank(user1);
        mdlCoin.approve(address(mdLedger), donationAmount);
        
        // 使用 vm.expectRevert 来捕获特定的错误消息
        vm.expectRevert("ERC20: transfer amount exceeds balance");
        mdLedger.donate(user2, donationAmount);
        
        vm.stopPrank();

        console.log("User1 balance:", mdlCoin.balanceOf(user1));
        console.log("Attempted donation amount:", donationAmount);
    }

    function testGetTotalMeritsAndDemerits() public {
        _recordMerit(user1, 100, "Good deed");
        _recordDemerit(user1, -50, "Bad deed");

        assertEq(mdLedger.getTotalMerits(user1), 100, "Total merits mismatch");
        assertEq(mdLedger.getTotalDemerits(user1), -50, "Total demerits mismatch");
    }

    function testMultipleDaysRecords() public {
        _recordMerit(user1, 100, "Day 1 good deed");
        vm.warp(block.timestamp + 1 days);
        _recordMerit(user1, 200, "Day 2 good deed");

        MDLedgerV2.Record memory day1Record = mdLedger.getDailyRecord(user1, (block.timestamp - 1 days) / 1 days);
        MDLedgerV2.Record memory day2Record = mdLedger.getDailyRecord(user1, block.timestamp / 1 days);

        assertEq(day1Record.merits, 100, "Day 1 merits mismatch");
        assertEq(day2Record.merits, 200, "Day 2 merits mismatch");

        _assertSummary(user1, 300, 0);
    }

    // 辅助函数用于减少代码重复
    function _recordMerit(address user, uint256 amount, string memory description) internal {
        vm.prank(user);
        mdLedger.recordMerit(amount, description);
    }

    function _recordDemerit(address user, int256 amount, string memory description) internal {
        vm.prank(user);
        mdLedger.recordDemerit(amount, description);
    }

    function _assertSummary(address user, uint256 expectedMerits, int256 expectedDemerits) internal {
        MDLedgerV2.Summary memory summary = mdLedger.getSummary(user);
        assertEq(summary.totalMerits, expectedMerits, "Total merits mismatch");
        assertEq(summary.totalDemerits, expectedDemerits, "Total demerits mismatch");
    }
}

```

对合约进行测试

```
cd MDLedger/
forge test
```

输出结果为：

```
yhb@yhbdeMacBook-Air MDLedger % forge test -vvvv --match-contract MDLedger                                  
[⠊] Compiling...
No files changed, compilation skipped

Ran 8 tests for test/MDLedger.t.sol:MDLedgerTest
[PASS] testGetTotalDemerits() (gas: 89444)
Traces:
  [109344] MDLedgerTest::testGetTotalDemerits()
    ├─ [95073] MDLedger::recordDemerit(-5, "Was rude to someone")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 0, demerits: -5, description: "Was rude to someone")
    │   └─ ← [Stop] 
    ├─ [4475] MDLedger::resetDailyRecord()
    │   ├─ emit DailyRecordReset(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], totalMerits: 0, totalDemerits: -5)
    │   └─ ← [Stop] 
    ├─ [536] MDLedger::getTotalDemerits(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] -5
    ├─ [0] VM::assertEq(-5, -5) [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testGetTotalMerits() (gas: 114956)
Traces:
  [134856] MDLedgerTest::testGetTotalMerits()
    ├─ [94918] MDLedger::recordMerit(10, "Helped someone in need")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    │   └─ ← [Stop] 
    ├─ [4475] MDLedger::resetDailyRecord()
    │   ├─ emit DailyRecordReset(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], totalMerits: 10, totalDemerits: 0)
    │   └─ ← [Stop] 
    ├─ [25118] MDLedger::recordMerit(7, "Donated to charity")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 7, demerits: 0, description: "Donated to charity")
    │   └─ ← [Stop] 
    ├─ [502] MDLedger::getTotalMerits(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] 17
    ├─ [0] VM::assertEq(17, 17) [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testRecordDemerit() (gas: 110687)
Traces:
  [110687] MDLedgerTest::testRecordDemerit()
    ├─ [0] VM::expectEmit(true, true, false, true)
    │   └─ ← [Return] 
    ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 0, demerits: -5, description: "Was rude to someone")
    ├─ [95073] MDLedger::recordDemerit(-5, "Was rude to someone")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 0, demerits: -5, description: "Was rude to someone")
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Was rude to someone", merits: 0, demerits: -5, timestamp: 1 })
    ├─ [0] VM::assertEq(-5, -5) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq("Was rude to someone", "Was rude to someone") [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testRecordMerit() (gas: 110513)
Traces:
  [110513] MDLedgerTest::testRecordMerit()
    ├─ [0] VM::expectEmit(true, true, false, true)
    │   └─ ← [Return] 
    ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    ├─ [94918] MDLedger::recordMerit(10, "Helped someone in need")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Helped someone in need", merits: 10, demerits: 0, timestamp: 1 })
    ├─ [0] VM::assertEq(10, 10) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq("Helped someone in need", "Helped someone in need") [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testRecordMultipleDemerits() (gas: 113616)
Traces:
  [113616] MDLedgerTest::testRecordMultipleDemerits()
    ├─ [95073] MDLedger::recordDemerit(-5, "Was rude to someone")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 0, demerits: -5, description: "Was rude to someone")
    │   └─ ← [Stop] 
    ├─ [5373] MDLedger::recordDemerit(-3, "Littered")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 0, demerits: -8, description: "Littered")
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Littered", merits: 0, demerits: -8, timestamp: 1 })
    ├─ [0] VM::assertEq(-8, -8) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq("Littered", "Littered") [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testRecordMultipleMerits() (gas: 113352)
Traces:
  [113352] MDLedgerTest::testRecordMultipleMerits()
    ├─ [94918] MDLedger::recordMerit(10, "Helped someone in need")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    │   └─ ← [Stop] 
    ├─ [5218] MDLedger::recordMerit(5, "Recycled waste")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 15, demerits: 0, description: "Recycled waste")
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Recycled waste", merits: 15, demerits: 0, timestamp: 1 })
    ├─ [0] VM::assertEq(15, 15) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq("Recycled waste", "Recycled waste") [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testResetAndRecordAgain() (gas: 171599)
Traces:
  [211399] MDLedgerTest::testResetAndRecordAgain()
    ├─ [94918] MDLedger::recordMerit(10, "Helped someone in need")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    │   └─ ← [Stop] 
    ├─ [47173] MDLedger::recordDemerit(-5, "Was rude to someone")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: -5, description: "Was rude to someone")
    │   └─ ← [Stop] 
    ├─ [2475] MDLedger::resetDailyRecord()
    │   ├─ emit DailyRecordReset(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], totalMerits: 10, totalDemerits: -5)
    │   └─ ← [Stop] 
    ├─ [25118] MDLedger::recordMerit(7, "Donated to charity")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 7, demerits: 0, description: "Donated to charity")
    │   └─ ← [Stop] 
    ├─ [25273] MDLedger::recordDemerit(-2, "Skipped exercise")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 7, demerits: -2, description: "Skipped exercise")
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Skipped exercise", merits: 7, demerits: -2, timestamp: 1 })
    ├─ [0] VM::assertEq(7, 7) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq(-2, -2) [staticcall]
    │   └─ ← [Return] 
    ├─ [787] MDLedger::getSummary(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Summary({ totalMerits: 17, totalDemerits: -7 })
    ├─ [0] VM::assertEq(17, 17) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq(-7, -7) [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

[PASS] testResetDailyRecord() (gas: 125412)
Traces:
  [162030] MDLedgerTest::testResetDailyRecord()
    ├─ [94918] MDLedger::recordMerit(10, "Helped someone in need")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: 0, description: "Helped someone in need")
    │   └─ ← [Stop] 
    ├─ [47173] MDLedger::recordDemerit(-5, "Was rude to someone")
    │   ├─ emit RecordUpdated(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], merits: 10, demerits: -5, description: "Was rude to someone")
    │   └─ ← [Stop] 
    ├─ [0] VM::expectEmit(true, true, false, true)
    │   └─ ← [Return] 
    ├─ emit DailyRecordReset(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], totalMerits: 10, totalDemerits: -5)
    ├─ [2475] MDLedger::resetDailyRecord()
    │   ├─ emit DailyRecordReset(user: MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496], totalMerits: 10, totalDemerits: -5)
    │   └─ ← [Stop] 
    ├─ [2129] MDLedger::getDailyRecord(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Record({ description: "Was rude to someone", merits: 0, demerits: 0, timestamp: 1 })
    ├─ [0] VM::assertEq(0, 0) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq(0, 0) [staticcall]
    │   └─ ← [Return] 
    ├─ [787] MDLedger::getSummary(MDLedgerTest: [0x7FA9385bE102ac3EAc297483Dd6233D62b3e1496]) [staticcall]
    │   └─ ← [Return] Summary({ totalMerits: 10, totalDemerits: -5 })
    ├─ [0] VM::assertEq(10, 10) [staticcall]
    │   └─ ← [Return] 
    ├─ [0] VM::assertEq(-5, -5) [staticcall]
    │   └─ ← [Return] 
    └─ ← [Stop] 

Suite result: ok. 8 passed; 0 failed; 0 skipped; finished in 10.78ms (15.40ms CPU time)

Ran 1 test suite in 9.37s (10.78ms CPU time): 8 tests passed, 0 failed, 0 skipped (8 total tests)
yhb@yhbdeMacBook-Air MDLedger % 
```

新建.env文件，设置环境，在 `script` 目录下创建一个新的部署脚本文件,将此脚本保存为 `script/DeployMDLedger.s.sol`。

```
cd MDLedger/
vim script/DeployMDLedger.s.sol
```

部署合约并打印合约地址。

```
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "forge-std/Script.sol";
import "../src/MDLedger.sol";

contract DeployMDLedger is Script {
    function run() external {

        // 开始广播交易
        vm.startBroadcast();

        // 部署合约
        MDLedger ledger = new MDLedger();

        // 停止广播交易
        vm.stopBroadcast();

        // 打印合约地址
        console.log("MDLedger deployed at:", address(ledger));
    }
}

```

部署合约到 Sepolia 测试网

```
source .env

forge script script/DeployMDLedger.s.sol --rpc-url ${RPC_URL} --broadcast --private-key ${PRIVATE_KEY} 
```

输出结果为：

```
hb@yhbdeMacBook-Air MDLedger % forge script script/DeployMDLedger.s.sol --rpc-url ${RPC_URL} --broadcast --private-key ${PRIVATE_KEY}
[⠊] Compiling...
[⠒] Compiling 2 files with Solc 0.8.25
[⠢] Solc 0.8.25 finished in 1.01s
Compiler run successful!
Script ran successfully.

== Logs ==
  MDLedger deployed at: 0x3275ba86b5B93EE59E9674909cB37b23833EA24E

## Setting up 1 EVM.

==========================

Chain 11155111

Estimated gas price: 3.516399878 gwei

Estimated total gas used for script: 724114

Estimated amount required: 0.002546274381258092 ETH

==========================

##### sepolia
✅  [Success]Hash: 0x476b1e468a85a885b7e5b09803ea33db6638d7d0dd6bc6b4ba482d557a26d001
Contract Address: 0x3275ba86b5B93EE59E9674909cB37b23833EA24E
Block: 6547725
Paid: 0.001158817461948885 ETH (557159 gas * 2.079868515 gwei)

✅ Sequence #1 on sepolia | Total Paid: 0.001158817461948885 ETH (557159 gas * avg 2.079868515 gwei)
                                                                                                                 

==========================

ONCHAIN EXECUTION COMPLETE & SUCCESSFUL.

Transactions saved to: /Users/yhb/MDLedger/broadcast/DeployMDLedger.s.sol/11155111/run-latest.json

Sensitive values saved to: /Users/yhb/MDLedger/cache/DeployMDLedger.s.sol/11155111/run-latest.json

```

可以在浏览器https://sepolia.etherscan.io/address/0x3275ba86b5B93EE59E9674909cB37b23833EA24E进行查看

使用以下命令验证部署到 Sepolia 网络的合约：

```
source .env

echo $ETHERSCAN_API_KEY

forge verify-contract --chain-id 11155111 0x1C51cA6E564f2F33812b8C2eea720220845C15A2 src/MDLedger.sol:MDLedger

forge verify-contract --chain-id 11155111 --num-of-optimizations 1000000 --etherscan-api-key ${ETHERSCAN_API_KEY} --compiler-version 0.8.15+commit.e14f2714 0x0970545BEAFd26c4ae42E6879bECF67cF346dAce src/MDLedger.sol:MDLedger

```

上面的验证不容易成功。



## 4. 前端开发

### 4.1. 初始化 React 项目

```
npx create-react-app frontend_mdledger
cd  frontend_mdledger
npm install viem web3modal ethers@^5.0.0 --legacy-peer-deps
```

在 `src` 目录下创建 `MDLedgerABI.json` 文件，在MDLedger/out/MDLedger.sol/MDLedger.json文件中找到并输出合约的ABI到新建文件中：

```
[
  {
    "type": "function",
    "name": "dailyRecords",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "description",
        "type": "string",
        "internalType": "string"
      },
      {
        "name": "merits",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "demerits",
        "type": "int256",
        "internalType": "int256"
      },
      {
        "name": "timestamp",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getDailyRecord",
    "inputs": [
      {
        "name": "_user",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "tuple",
        "internalType": "struct MDLedger.Record",
        "components": [
          {
            "name": "description",
            "type": "string",
            "internalType": "string"
          },
          {
            "name": "merits",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "demerits",
            "type": "int256",
            "internalType": "int256"
          },
          {
            "name": "timestamp",
            "type": "uint256",
            "internalType": "uint256"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getSummary",
    "inputs": [
      {
        "name": "_user",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "tuple",
        "internalType": "struct MDLedger.Summary",
        "components": [
          {
            "name": "totalMerits",
            "type": "uint256",
            "internalType": "uint256"
          },
          {
            "name": "totalDemerits",
            "type": "int256",
            "internalType": "int256"
          }
        ]
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getTotalDemerits",
    "inputs": [
      {
        "name": "_user",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "int256",
        "internalType": "int256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "getTotalMerits",
    "inputs": [
      {
        "name": "_user",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "",
        "type": "uint256",
        "internalType": "uint256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "recordDemerit",
    "inputs": [
      {
        "name": "_demerits",
        "type": "int256",
        "internalType": "int256"
      },
      {
        "name": "_description",
        "type": "string",
        "internalType": "string"
      }
    ],
    "outputs": [
      
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "recordMerit",
    "inputs": [
      {
        "name": "_merits",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "_description",
        "type": "string",
        "internalType": "string"
      }
    ],
    "outputs": [
      
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "resetDailyRecord",
    "inputs": [
      
    ],
    "outputs": [
      
    ],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "summaries",
    "inputs": [
      {
        "name": "",
        "type": "address",
        "internalType": "address"
      }
    ],
    "outputs": [
      {
        "name": "totalMerits",
        "type": "uint256",
        "internalType": "uint256"
      },
      {
        "name": "totalDemerits",
        "type": "int256",
        "internalType": "int256"
      }
    ],
    "stateMutability": "view"
  },
  {
    "type": "event",
    "name": "DailyRecordReset",
    "inputs": [
      {
        "name": "user",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "totalMerits",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "totalDemerits",
        "type": "int256",
        "indexed": false,
        "internalType": "int256"
      }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "RecordUpdated",
    "inputs": [
      {
        "name": "user",
        "type": "address",
        "indexed": true,
        "internalType": "address"
      },
      {
        "name": "merits",
        "type": "uint256",
        "indexed": false,
        "internalType": "uint256"
      },
      {
        "name": "demerits",
        "type": "int256",
        "indexed": false,
        "internalType": "int256"
      },
      {
        "name": "description",
        "type": "string",
        "indexed": false,
        "internalType": "string"
      }
    ],
    "anonymous": false
  }
]
```

### 4.2. 配置 Web3Modal 和 Viem

在 `src` 目录下创建 `connectWallet.js` 文件：

```
import { ethers } from 'ethers';
import Web3Modal from 'web3modal';

const providerOptions = {};

const web3Modal = new Web3Modal({
  cacheProvider: false,
  providerOptions, 
});

export async function connectWallet() {
  const instance = await web3Modal.connect();
  const provider = new ethers.providers.Web3Provider(instance);
  const signer = provider.getSigner();
  return signer;
}
```

### 4.3. 区块链交互 (Viem)

在 `src` 目录下创建 `interact.js` 文件：

```
import { Contract } from 'ethers';
import { connectWallet } from './connectWallet';
import MDLedgerABI from './MDLedgerABI.json'; // 将合约ABI保存到此文件

const contractAddress = "0x3275ba86b5B93EE59E9674909cB37b23833EA24E";

export async function recordMerit(merits, description) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  await contract.recordMerit(merits, description);
}

export async function recordDemerit(demerits, description) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  await contract.recordDemerit(demerits, description);
}

export async function resetDailyRecord() {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  await contract.resetDailyRecord();
}

export async function getDailyRecord(userAddress) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  return await contract.getDailyRecord(userAddress);
}

export async function getSummary(userAddress) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  return await contract.getSummary(userAddress);
}

export async function getTotalMerits(userAddress) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  return await contract.getTotalMerits(userAddress);
}

export async function getTotalDemerits(userAddress) {
  const signer = await connectWallet();
  const contract = new Contract(contractAddress, MDLedgerABI, signer);
  return await contract.getTotalDemerits(userAddress);
}
```

### 4.4. 构建 React 前端

在 `App.js` 中：

```
import React, { useState, useEffect, useCallback } from 'react';
import { recordMerit, recordDemerit, getTotalMerits, getTotalDemerits } from './interact';
import './App.css';

function App() {
  const [merits, setMerits] = useState(0);
  const [demerits, setDemerits] = useState(0);
  const [description, setDescription] = useState("");
  const [totalMerits, setTotalMerits] = useState(0);
  const [totalDemerits, setTotalDemerits] = useState(0);
  const [total, setTotal] = useState(0);
  const [user, setUser] = useState("");
  const [type, setType] = useState("功德");

  // 获取用户地址
  useEffect(() => {
    async function fetchUser() {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setUser(accounts[0]);
      } catch (error) {
        console.error('Error fetching user:', error.message);
      }
    }
    fetchUser();
  }, []);

  // 统一的提交处理函数
  const handleSubmit = async () => {
    try {
      if (!user) {
        alert('Please sign in to MetaMask to continue.');
        return;
      }
      
      if (type === "功德") {
        await recordMerit(merits, description);
        console.log('Merit recorded successfully');
      } else {
        await recordDemerit(demerits, description);
        console.log('Demerit recorded successfully');
      }

      await calculateTotals();
    } catch (error) {
      console.error('Error recording merit/demerit:', error.message);
    }
  };

  const calculateTotals = useCallback(async () => {
    try {
      const totalMerits = await getTotalMerits(user);
      const totalDemerits = await getTotalDemerits(user);
  
      // 确保 totalDemerits 为负数
      const negativeTotalDemerits = -Math.abs(parseInt(totalDemerits));
  
      setTotalMerits(totalMerits.toString());
      setTotalDemerits(negativeTotalDemerits.toString()); // 保持负数显示
      
      // 计算总计：总功 + 总过（负数）
      const totalValue = parseInt(totalMerits) + negativeTotalDemerits;
      setTotal(totalValue);
    } catch (error) {
      console.error('Error calculating totals:', error.message);
    }
  }, [user]);
  
  

  useEffect(() => {
    if (user) {
      calculateTotals();
    }
  }, [user, calculateTotals]);

  return (
    <div className="container">
      <h1>web3——MDLedger（功过格细表）</h1>
      
      <table>
        <thead>
          <tr>
            <th>user</th>
            <th>日期</th>
            <th>功过类型 (功/过)</th>
            <th>描述</th>
            <th>得分</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><input type="text" placeholder="用户名" value={user} readOnly /></td>
            <td><input type="date" /></td>
            <td>
              <select onChange={e => {
                setType(e.target.value);
                if (e.target.value === "功德") {
                  setDemerits(0);
                } else {
                  setMerits(0);
                }
              }}>
                <option value="功德">功德</option>
                <option value="过失">过失</option>
              </select>
            </td>
            <td><textarea placeholder="描述" onChange={e => setDescription(e.target.value)} /></td>
            <td><input type="number" placeholder="得分" onChange={e => {
              let value = parseInt(e.target.value);
              if (type === "过失" && value > 0) {
                value = -value; // 如果是过失且输入的是正数，则自动转换为负数
              }
              if (type === "功德") {
                setMerits(value);
              } else {
                setDemerits(value);
              }
            }} /></td>
          </tr>
        </tbody>
      </table>
      <button onClick={handleSubmit}>提交</button>

      <h1>web3——MDLedger（功过格总表）</h1>
      
      <table>
        <thead>
          <tr>
            <th>user</th>
            <th>总功</th>
            <th>总过</th>
            <th>总计</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><input type="text" placeholder="用户名" value={user} readOnly /></td>
            <td>{totalMerits}</td>
            <td>{totalDemerits}</td>
            <td>{total}</td>
          </tr>
        </tbody>
      </table>
      <button onClick={calculateTotals}>查询</button>
    </div>
  );
}

export default App;

```

### 4.5. UI调整

根据上传的图片样式，使用 App.css 进行页面布局调整。将表格样式应用于记录功过细表和功过总表部分。

```
.container {
  width: 80%;
  margin: 0 auto;
  text-align: center;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 20px;
}

th, td {
  border: 1px solid black;
  padding: 8px;
  text-align: center;
}

th {
  background-color: #f2f2f2;
}

textarea {
  width: 100%;
  height: 50px;
}

input[type="text"], input[type="number"], input[type="date"], select {
  width: 70%;
  padding: 5px;
}

button {
  margin-top: 20px;
  padding: 10px 20px;
  font-size: 16px;
  cursor: pointer;
}

h1 {
  margin-top: 40px;
}

```

## 5. 运行与部署

### 5.1. 本地运行

```
npm start
```

![image-20240822143911473](/Users/yhb/Library/Application Support/typora-user-images/image-20240822143911473.png)

### 5.2. 部署到 Vercel 

可以将前端项目部署到 Vercel，实现 DApp 的在线访问。

将这个项目部署到Vercel，你需要按照以下步骤进行操作：

并安装`vercel` CLI工具：

```undefined
npm install -g vercel --legacy-peer-deps
```

输出结果为：

```
yhb@yhbdeMacBook-Air frontend_mdledger % npm install -g vercel
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated npmlog@5.0.1: This package is no longer supported.
npm warn deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported
npm warn deprecated fsevents@2.1.3: "Please update to latest v2.3 or v2.2"
npm warn deprecated are-we-there-yet@2.0.0: This package is no longer supported.
npm warn deprecated glob@7.2.3: Glob versions prior to v9 are no longer supported
npm warn deprecated debug@4.1.1: Debug versions >=3.2.0 <3.2.7 || >=4 <4.3.1 have a low-severity ReDos regression when used in a Node.js environment. It is recommended you upgrade to 3.2.7 or 4.3.1. (https://github.com/visionmedia/debug/issues/797)
npm warn deprecated gauge@3.0.2: This package is no longer supported.
npm warn deprecated uuid@3.3.2: Please upgrade  to version 7 or higher.  Older versions may use Math.random() in certain circumstances, which is known to be problematic.  See https://v8.dev/blog/math-random for details.

changed 247 packages in 3s

17 packages are looking for funding
  run `npm fund` for details
```

### 创建一个 Vercel 配置文件

在你的项目根目录下创建一个`vercel.json`文件

```
vim vercel.json
```

内容如下：

```css
{
  "version": 2,
  "builds": [
    {
      "src": "index.html",
      "use": "@vercel/static"
    }
  ],
  "routes": [
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

注释：

**1、整体结构**

整个文件是一个 JSON 对象，包含了三个主要属性："version"、"builds" 和 "routes"。

**2、"version" 属性**

1. `"version": 2`：表示这个配置文件的版本号为 2。

**3、"builds" 属性**

1. 这是一个数组，其中每个元素定义了一个构建步骤。
   - `"src": "index.html"`：指定要构建的源文件为`index.html`。
   - `"use": "@vercel/static"`：表示使用 Vercel 的静态文件构建器。这个构建器通常用于静态网站，它会将指定的源文件进行处理，以便在 Vercel 上部署。

**4、"routes" 属性**

也是一个数组，用于定义路由规则。

- `"src": "/(.*)"`：这是一个正则表达式，表示匹配任何路径。
- `"dest": "/index.html"`：表示无论请求的路径是什么，都将其重定向到`index.html`文件。这个设置通常用于单页应用程序（SPA），其中所有的路由都由客户端的 JavaScript 处理，服务器只需要返回`index.html`文件，然后客户端根据 URL 进行路由切换。

总的来说，这个配置文件告诉 Vercel 如何构建和部署你的项目。它指定了要构建的源文件，使用的构建器，以及路由规则，以便在 Vercel 的服务器上正确地处理请求并返回相应的内容。

### 部署到 Vercel

在终端中运行以下命令登录到你的Vercel账户（如果你还没有Vercel账户，可以在命令行中注册）：

```undefined
vercel login
```

输出结果：

```solidity
yhb@yhbdeMacBook-Air frontend_mdledger % vercel login
(node:628) [DEP0040] DeprecationWarning: The `punycode` module is deprecated. Please use a userland alternative instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
Vercel CLI 37.0.0
? Log in to Vercel (Use arrow keys)
❯ Continue with GitHub
  Continue with GitLab
  Continue with Bitbucket
  Continue with Email
  Continue with SAML Single Sign-On
 ─────────────────────────────────
  Cancel
  
yhb@yhbdeMacBook-Air frontend_mdledger % vercel login
(node:628) [DEP0040] DeprecationWarning: The punycode module is deprecated. Please use a userland alternative instead.
(Use node --trace-deprecation ... to show where the warning was created)
Vercel CLI 37.0.0
? Log in to Vercel Continue with GitHub
> Success! GitHub authentication complete for 1131764933@qq.com
Congratulations! You are now logged in. In order to deploy something, run vercel.
💡  Connect your Git Repositories to deploy every branch push automatically (https://vercel.link/git).
```

然后在项目根目录中运行以下命令来部署项目：

```undefined
vercel
```

输出结果为：

```
yhb@yhbdeMacBook-Air frontend_mdledger % vercel
(node:1043) [DEP0040] DeprecationWarning: The `punycode` module is deprecated. Please use a userland alternative instead.
(Use `node --trace-deprecation ...` to show where the warning was created)
Vercel CLI 37.0.0
? Set up and deploy “~/frontend_mdledger”? yes
? Which scope do you want to deploy to? egama's projects
? Link to existing project? no
? What’s your project’s name? frontend-mdledger
? In which directory is your code located? ./
🔗  Linked to egamas-projects/frontend-mdledger (created .vercel and added it to .gitignore)
🔍  Inspect: https://vercel.com/egamas-projects/frontend-mdledger/uZqvV1SsPWtJHw1UVazqx8tTM4gp [6s]
✅  Production: https://frontend-mdledger-at3g1n506-egamas-projects.vercel.app [6s]
📝  Deployed to production. Run `vercel --prod` to overwrite later (https://vercel.link/2F).
💡  To change the domain or build command, go to https://vercel.com/egamas-projects/frontend-mdledger/settings
yhb@yhbdeMacBook-Air frontend_mdledger % 
```

Vercel会提示你选择项目的相关设置，一般直接按回车键选择默认设置即可。部署成功后，Vercel会生成一个访问链接，并显示在终端中。

### 5. 查看部署的项目

访问Vercel提供的链接，你应该会看到你的网页。

## 6. 结论

通过上述步骤，您可以创建一个功能完整的 `web3——MDLedger（功过格）` DApp。该应用可以记录用户的功德和过失，并在每天结束后自动更新合计数据。前端界面也将展示这些信息，用户可以方便地管理自己的功过记录。