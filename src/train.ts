import { T } from "./libs/types/common";

/* console.log("Hello world");

// Z-Task
function sumEvents(arr: number[]): number{
    let newArray:number[] = [];
    let result: number = 0;
    for(let num of arr){
        if(num%2==0){
           result+=num;
        }   
    }
    return result;
}
const array: number[] = [1,2,3,4,5,6];
console.log(sumEvents(array));
 */
/* // Y - Task
function findIntersection(arr1: number[], arr2: number[]): number[]{
    return arr1.filter((value) => arr2.includes(value));
}
const array: number[] = [1,2,3,4,5];
const array2: number[] = [3,4,5,6,7,8];
console.log(findIntersection(array, array2)); */


// X-Task
/* function countOccurrences(obj: Record<string, any>, str: string): number {
    let count = 0;
    for (let key in obj) {
        if (key === str) {
            count++;
        }
        if (typeof obj[key] === "object" && obj[key] !== null) {
            count += countOccurrences(obj[key], str);
        }
    }
    return count;
}
console.log(
    countOccurrences(
        {
            model: "Bugatti",
            steer: {
                model: "HANKOOK",
                size: 30
            }
        },
        "model"
    )
);
 */



// W-TASK
/* function chunkArray<T>(array: T[], length: number): T[][] {
    if (length <= 0) {
        throw new RangeError("length must be greater than 0");
    }

    const chunks: T[][] = [];
    for (let i = 0; i < array.length; i += length) {
        chunks.push(array.slice(i, i + length));
    }
    return chunks;
}
const arr = [1,2,3,4,5,6,7,8,9,11,12,13,14];
console.log(chunkArray(arr, 5)); */




// V -Task
/* function countChars(str: string): Record<string, number>{
    const result: Record<string, number> = {};
    for(const char of str){
        if(result[char]){
            result[char]++;
        }else{
            result[char] = 1;
        }
    }
    return result;
}
console.log(countChars("Xushnid")); */


// U - Task
/* function getOddNumbers(number: number): number {
    let son= 0;
    const oddNumbers: number[] = [];
    while (son < number) {
        if (son % 2 === 1) {
            oddNumbers.push(son);
        }
        son++;
    }
    return oddNumbers.length;
}
console.log(getOddNumbers(10)); */


// T - Task
/* function sortedArrays(arr: number[], arr2: number[]): number[]{
    const res = arr.concat(arr2).sort();
    return res;
}
const array = [1,2,3];
const array2 = [6,5,4];
console.log(sortedArrays(array, array2)); */

//S - TAsk
/* function missingNumbers(arr: number[]): number[] {
    let res = arr.sort((a,b)=>a-b);
    let finalRes: number[] = [];
    const maxNum = res[res.length-1];
    const minNum = res[0];
    for(let i = minNum; i<maxNum; i++){
        if(!res.includes(i)){
            finalRes.push(i);
        }
    }
    return finalRes;
}
const iniatalArray = [1,4,5,8,12,];
console.log(missingNumbers(iniatalArray));
 */



// R -Task
/* function calculate(a: string, b: string): number{
    let number;
    number = parseInt(a)+parseInt(b);

    return number;
}
const res = calculate("1", "2");
console.log(res) */



// Q - Task
/* function hasPropety(obj: object, isPropety: string) : boolean{
    let res =  Object.keys(obj);
    for(let key of res){
        if(key === isPropety){
            return true;
        }
    }
    return false;
}
const person = {
    name: "Declan",
    age: 21
}
const isTrue = hasPropety(person, "name");
console.log(isTrue);
 */



// P-Task
/* const User = {
    name: "Ali",
    age: 24,
    email: "ali@gmail.com"
}
function objectToArray (arr: Object): Array<T>{
    const resArr = [];
    const res = Object.entries(arr);
    for(let loop of res){
        resArr.push(loop);
    }
    return resArr;
}

const res = objectToArray(User)
console.log(res); */



/* // O - Task
function numberSum(arr: any[]){
    let res = 0;
    for(let num of arr){
        if(typeof num === "number"){
            res += num;
        }
    }
    console.log(res);
}

const arrayBu = [1,"ali", "vali", 4,5, true, 9]
numberSum(arrayBu);
 */
// N - Task
/* function getPalindronCheck(text: string): boolean{
    const reversedText = text.split('').reverse().join("");

    console.log(reversedText)
    if(text === reversedText){
        return true
    }
    return false;
}
 const a= getPalindronCheck("qovoq");
 console.log(a); */





// M - Task
/* const arr12 = [1,2,3,4];
function getSquare(arr: number[]): number[] {
    let a = 0;
    const squaredArr = []

    for(let num of arr){
        squaredArr.push(Math.pow(num,2));
    }
    for(let res of squaredArr){
        //console.log(res);
    }
    return squaredArr;
}

const newArr = getSquare(arr12);
console.log(newArr); */



// O - Task
/* function numberSum(arr: any[]){
    let res = 0;
    for(let num of arr){
        if(typeof num === "number"){
            res += num;
        }
    }
    console.log(res);
}

const arrayBu = [1,"ali", "vali", 4,5, true, 9]
numberSum(arrayBu); */



/* You are given two non-empty linked lists representing two non-negative integers. The digits are stored in reverse order, and each of their nodes contains a single digit. Add the two numbers and return the sum as a linked list.

You may assume the two numbers do not contain any leading zero, except the number 0 itself. */

/* const l1 = [2, 4, 3]
const l2 = [5, 6, 4]

function addTwoNumbers(
    l1: ListNode | null,
    l2: ListNode | null
): ListNode | null {
    const dummy = new ListNode(0);
    let current = dummy;
    let carry = 0;

    while (l1 !== null || l2 !== null || carry !== 0) {
        const num1 = l1?.val ?? 0;
        const num2 = l2?.val ?? 0;

        const sum = num1 + num2 + carry;

        carry = Math.floor(sum / 10);

        current.next = new ListNode(sum % 10);
        current = current.next;

        l1 = l1?.next ?? null;
        l2 = l2?.next ?? null;
    }

    return dummy.next;
}
class ListNode {
    val: number;
    next: ListNode | null;

    constructor(val: number = 0, next: ListNode | null = null) {
        this.val = val;
        this.next = next;
    }
} */

/* Given an integer x, return true if x is a palindrome, and false otherwise. */

function isPalindrome(x: number): boolean {
    if (x < 0) return false;

    const str = x.toString();

    return str === str.split("").reverse().join("");
}

console.log(isPalindrome(121));   // true
console.log(isPalindrome(-121));  // false
console.log(isPalindrome(10));    // false
console.log(isPalindrome(1221));  // true
console.log(isPalindrome(0));     // true