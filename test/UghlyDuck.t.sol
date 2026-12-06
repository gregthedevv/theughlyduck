// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {Test} from "forge-std/Test.sol";
import {UghlyDuck} from "../public/contracts/UghlyDuck.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract NoReceiver {}

contract UghlyDuckTest is Test {
    UghlyDuck duck;
    address owner = address(this);
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    uint256 constant PRICE = 0.01 ether;

    receive() external payable {}

    function setUp() public {
        duck = new UghlyDuck("The Ughly Duck", "TUD", 111, PRICE, 5, "https://example.com/hidden.json");
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);
    }

    function _open() internal { duck.setMintOpen(true); }

    function test_Config() public view {
        assertEq(duck.name(), "The Ughly Duck");
        assertEq(duck.symbol(), "TUD");
        assertEq(duck.MAX_SUPPLY(), 111);
        assertEq(duck.price(), PRICE);
        assertEq(duck.maxPerWallet(), 5);
        assertFalse(duck.mintOpen());
        assertEq(duck.owner(), owner);
    }

    function test_MintClosedReverts() public {
        vm.prank(alice);
        vm.expectRevert(UghlyDuck.MintClosed.selector);
        duck.mint{value: PRICE}(1);
    }

    function test_MintAssignsIdsFromOne() public {
        _open();
        vm.prank(alice);
        duck.mint{value: 3 * PRICE}(3);
        assertEq(duck.totalSupply(), 3);
        assertEq(duck.ownerOf(1), alice);
        assertEq(duck.ownerOf(3), alice);
        assertEq(duck.balanceOf(alice), 3);
        assertEq(duck.mintedBy(alice), 3);
        assertEq(address(duck).balance, 3 * PRICE);
    }

    function test_WrongPaymentReverts() public {
        _open();
        vm.startPrank(alice);
        vm.expectRevert(UghlyDuck.WrongPayment.selector);
        duck.mint{value: PRICE}(2);
        vm.expectRevert(UghlyDuck.WrongPayment.selector);
        duck.mint{value: 3 * PRICE}(2);
        vm.stopPrank();
    }

    function test_ZeroQuantityReverts() public {
        _open();
        vm.prank(alice);
        vm.expectRevert(UghlyDuck.ZeroQuantity.selector);
        duck.mint(0);
    }

    function test_WalletLimit() public {
        _open();
        vm.startPrank(alice);
        duck.mint{value: 4 * PRICE}(4);
        vm.expectRevert(UghlyDuck.WalletLimit.selector);
        duck.mint{value: 2 * PRICE}(2);
        duck.mint{value: PRICE}(1);
        vm.stopPrank();
        assertEq(duck.mintedBy(alice), 5);
    }

    function test_SoldOutAndNeverAboveMax() public {
        duck.setMaxPerWallet(1000);
        _open();
        vm.deal(alice, 100 ether);
        vm.prank(alice);
        duck.mint{value: 106 * PRICE}(106);
        duck.ownerMint(bob, 4);
        vm.prank(bob);
        vm.expectRevert(UghlyDuck.SoldOut.selector);
        duck.mint{value: 2 * PRICE}(2);
        vm.prank(bob);
        duck.mint{value: PRICE}(1);
        assertEq(duck.totalSupply(), 111);
        assertEq(duck.balanceOf(bob), 5);
        vm.expectRevert(UghlyDuck.SoldOut.selector);
        duck.ownerMint(bob, 1);
    }

    function test_OnlyOwnerFunctions() public {
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        duck.setMintOpen(true);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        duck.ownerMint(alice, 1);
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        duck.setBaseURI("ipfs://x/");
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        duck.withdraw(payable(alice));
        vm.expectRevert(abi.encodeWithSelector(Ownable.OwnableUnauthorizedAccount.selector, alice));
        duck.setPrice(0);
        vm.stopPrank();
    }

    function test_HiddenThenRevealedURI() public {
        _open();
        vm.prank(alice);
        duck.mint{value: PRICE}(1);
        assertEq(duck.tokenURI(1), "https://example.com/hidden.json");
        assertFalse(duck.revealed());
        duck.setBaseURI("https://example.com/metadata/");
        assertTrue(duck.revealed());
        assertEq(duck.tokenURI(1), "https://example.com/metadata/1.json");
        vm.expectRevert();
        duck.tokenURI(2); // not minted
    }

    function test_LockMetadata() public {
        vm.expectRevert(bytes("reveal first"));
        duck.lockMetadata();
        duck.setBaseURI("https://example.com/metadata/");
        duck.lockMetadata();
        vm.expectRevert(UghlyDuck.Locked.selector);
        duck.setBaseURI("https://evil.example/");
        vm.expectRevert(UghlyDuck.Locked.selector);
        duck.setHiddenURI("x");
    }

    function test_Withdraw() public {
        _open();
        vm.prank(alice);
        duck.mint{value: 5 * PRICE}(5);
        address payable to = payable(makeAddr("treasury"));
        duck.withdraw(to);
        assertEq(to.balance, 5 * PRICE);
        assertEq(address(duck).balance, 0);
        vm.expectRevert(UghlyDuck.NothingToWithdraw.selector);
        duck.withdraw(to);
    }

    function test_ContractWithoutReceiverCannotMint() public {
        _open();
        NoReceiver c = new NoReceiver();
        vm.deal(address(c), 1 ether);
        vm.prank(address(c));
        vm.expectRevert();
        duck.mint{value: PRICE}(1);
    }

    function testFuzz_SupplyNeverExceeded(uint8 a, uint8 b, uint8 c) public {
        duck.setMaxPerWallet(1000);
        _open();
        vm.deal(alice, 1000 ether);
        uint256[3] memory qs = [uint256(a) % 60 + 1, uint256(b) % 60 + 1, uint256(c) % 60 + 1];
        for (uint256 i; i < 3; ++i) {
            uint256 q = qs[i];
            bool over = duck.totalSupply() + q > 111; // read before prank: prank applies to the next call only
            vm.prank(alice);
            if (over) {
                vm.expectRevert(UghlyDuck.SoldOut.selector);
                duck.mint{value: q * PRICE}(q);
            } else {
                duck.mint{value: q * PRICE}(q);
            }
        }
        assertLe(duck.totalSupply(), 111);
        assertEq(address(duck).balance, duck.totalSupply() * PRICE);
    }
}
